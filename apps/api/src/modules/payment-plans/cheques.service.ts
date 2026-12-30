import { ChequeStatus, DealStatus, InstallmentStatus, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import type { AuthUser } from '../../types/auth.js'
import { applyPayment, lockDeal, paidTotal, ConflictError, NotFoundError } from './payment-plans.service.js'
import type { ChequeStatusInput, CreateChequeInput, ListChequesQuery, ReplaceChequeInput } from './cheques.schema.js'

// Error messages are codes; the web translates them.

/** Cheques still expected to turn into money. */
const OPEN: ChequeStatus[] = ['RECEIVED', 'DEPOSITED']

const FROM: Record<ChequeStatusInput['status'], ChequeStatus[]> = {
  DEPOSITED: ['RECEIVED', 'BOUNCED'],
  CLEARED:   ['DEPOSITED'],
  BOUNCED:   ['DEPOSITED'],
  CANCELLED: ['RECEIVED'],
}

const select = {
  id: true, dealId: true, installmentId: true, chequeNumber: true, bankName: true, amount: true,
  dueDate: true, status: true, depositedAt: true, clearedAt: true, bouncedAt: true, bounceReason: true, notes: true,
  deal: { select: { dealNumber: true, customer: { select: { fullName: true } } } },
} satisfies Prisma.ChequeSelect

async function insert(
  tx: Prisma.TransactionClient,
  actor: AuthUser,
  deal: Awaited<ReturnType<typeof lockDeal>>,
  input: ReplaceChequeInput & { installmentId?: string | null; replacesId?: string },
) {
  if (deal.status === DealStatus.CANCELLED) throw new ConflictError('dealCancelled')
  const amount = new Prisma.Decimal(input.amount)
  const openSum = async (where: Prisma.ChequeWhereInput) =>
    (await tx.cheque.aggregate({ where: { ...where, status: { in: OPEN } }, _sum: { amount: true } }))._sum.amount ?? new Prisma.Decimal(0)

  // Cheques in hand must not add up to more than is still owed.
  const owed = (deal.paymentPlan?.totalAmount ?? deal.netSaleValue).minus(await paidTotal(tx, deal.id))
  if ((await openSum({ dealId: deal.id })).plus(amount).gt(owed)) throw new ConflictError('exceedsBalance')

  if (input.installmentId) {
    const inst = await tx.installment.findFirst({
      where: { id: input.installmentId, dealId: deal.id, status: { not: InstallmentStatus.CANCELLED } },
      select: { remainingAmount: true },
    })
    if (!inst) throw new NotFoundError('installmentNotFound')
    if ((await openSum({ installmentId: input.installmentId })).plus(amount).gt(inst.remainingAmount)) {
      throw new ConflictError('exceedsBalance')
    }
  }

  try {
    const cheque = await tx.cheque.create({
      data: {
        organizationId: actor.organizationId, dealId: deal.id, installmentId: input.installmentId ?? null,
        chequeNumber: input.chequeNumber, bankName: input.bankName, amount,
        dueDate: new Date(input.dueDate), notes: input.notes ?? null, replacesId: input.replacesId ?? null,
      },
      select,
    })
    await writeAudit(tx, actor, 'CREATE', 'Cheque', cheque.id, undefined, {
      dealId: deal.id, chequeNumber: input.chequeNumber, amount: amount.toFixed(2),
    })
    return cheque
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictError('duplicate')
    throw e
  }
}

export async function createCheque(actor: AuthUser, input: CreateChequeInput) {
  return prisma.$transaction(async (tx) => insert(tx, actor, await lockDeal(tx, input.dealId, actor.organizationId), input))
}

/** Locks the cheque's deal, then re-reads the cheque so two requests cannot both act on it. */
async function lockCheque(tx: Prisma.TransactionClient, actor: AuthUser, id: string) {
  const found = await tx.cheque.findFirst({ where: { id, organizationId: actor.organizationId }, select: { dealId: true } })
  if (!found) throw new NotFoundError('notFound')
  const deal = await lockDeal(tx, found.dealId, actor.organizationId)
  const cheque = await tx.cheque.findUniqueOrThrow({ where: { id } })
  return { deal, cheque }
}

export async function setChequeStatus(actor: AuthUser, id: string, input: ChequeStatusInput) {
  return prisma.$transaction(async (tx) => {
    const { deal, cheque } = await lockCheque(tx, actor, id)
    if (!FROM[input.status].includes(cheque.status)) throw new ConflictError('wrongStatus')

    if (input.status === 'DEPOSITED' && cheque.status === 'BOUNCED' && actor.collections?.redepositBounced === false) {
      throw new ConflictError('noRedeposit')
    }

    const data: Prisma.ChequeUncheckedUpdateInput = { status: input.status }
    if (input.status === 'DEPOSITED') data.depositedAt = new Date()
    if (input.status === 'BOUNCED') Object.assign(data, { bouncedAt: new Date(), bounceReason: input.reason })
    if (input.status === 'CLEARED') {
      data.clearedAt = new Date(input.date)
      try {
        const payment = await applyPayment(tx, actor, deal, {
          dealId: deal.id, installmentId: cheque.installmentId ?? undefined, amount: cheque.amount.toNumber(),
          method: 'CHEQUE', referenceNumber: cheque.chequeNumber, paidAt: input.date,
        })
        data.paymentId = payment.id
      } catch (e) {
        if (e instanceof ConflictError) throw new ConflictError('cannotClear')
        throw e
      }
    }

    await writeAudit(tx, actor, 'UPDATE', 'Cheque', id, { status: cheque.status }, {
      status: input.status, ...(input.status === 'BOUNCED' ? { reason: input.reason } : {}),
    })
    return tx.cheque.update({ where: { id }, data, select })
  })
}

export async function replaceCheque(actor: AuthUser, id: string, input: ReplaceChequeInput) {
  return prisma.$transaction(async (tx) => {
    const { deal, cheque } = await lockCheque(tx, actor, id)
    if (cheque.status !== 'RECEIVED' && cheque.status !== 'BOUNCED') throw new ConflictError('wrongStatus')
    // Retire the old one first so it no longer counts against the balance.
    await tx.cheque.update({ where: { id }, data: { status: 'REPLACED' } })
    await writeAudit(tx, actor, 'UPDATE', 'Cheque', id, { status: cheque.status }, { status: 'REPLACED' })
    return insert(tx, actor, deal, { ...input, installmentId: cheque.installmentId, replacesId: id })
  })
}

export async function listCheques(actor: AuthUser, query: ListChequesQuery) {
  const where: Prisma.ChequeWhereInput = { organizationId: actor.organizationId, dealId: query.dealId, status: query.status }
  if (query.dueToDeposit) {
    const tomorrow = new Date()
    tomorrow.setUTCHours(24, 0, 0, 0)
    Object.assign(where, { status: 'RECEIVED', dueDate: { lt: tomorrow } })
  }
  const [data, total] = await Promise.all([
    prisma.cheque.findMany({
      where, select, orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit, take: query.limit,
    }),
    prisma.cheque.count({ where }),
  ])
  return { data, total, page: query.page, limit: query.limit }
}
