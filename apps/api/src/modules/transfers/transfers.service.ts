import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { closeRequests } from '../owner-requests/owner-requests.service.js'
import { readScope } from '../../lib/sales-rules.js'
import type { AuthUser } from '../../types/auth.js'

export const rulesSchema = z.object({
  feeType: z.enum(['FIXED', 'PERCENT']),
  feeValue: z.string().trim().regex(/^\d{1,12}(\.\d{1,2})?$/),
  minPaidPct: z.number().min(0).max(100),
  blockOverdue: z.boolean(),
  blockUnpaidCharges: z.boolean(),
}).refine((r) => r.feeType !== 'PERCENT' || Number(r.feeValue) <= 100, { message: 'A percentage cannot exceed 100', path: ['feeValue'] })
export type TransferRules = z.infer<typeof rulesSchema>
export const requestSchema = z.object({ toCustomerId: z.string().min(1).max(40) })
export const decideSchema = z.object({ approve: z.boolean(), feeReference: z.string().trim().max(100).default('') })

export const DEFAULT_RULES: TransferRules = { feeType: 'PERCENT', feeValue: '0', minPaidPct: 0, blockOverdue: true, blockUnpaidCharges: true }

class TransferError extends Error {
  constructor(message: string, readonly statusCode: number) { super(message); this.name = 'TransferError' }
}

export async function getRules(actor: AuthUser, db: Prisma.TransactionClient = prisma): Promise<TransferRules> {
  const org = await db.organization.findUniqueOrThrow({ where: { id: actor.organizationId }, select: { settings: true } })
  return { ...DEFAULT_RULES, ...(org.settings as { transfer?: Partial<TransferRules> } | null)?.transfer }
}

export async function saveRules(actor: AuthUser, rules: TransferRules) {
  // Merged in the database, so another settings change at the same moment is not lost.
  await prisma.$executeRaw`UPDATE organizations SET settings = COALESCE(settings, '{}'::jsonb) || ${JSON.stringify({ transfer: rules })}::jsonb WHERE id = ${actor.organizationId}`
  await writeAudit(prisma, actor, 'UPDATE', 'transfer-rules', actor.organizationId, undefined, rules)
  return rules
}

const sum = (rows: { amount: Prisma.Decimal }[]) => rows.reduce((t, r) => t.plus(r.amount), new Prisma.Decimal(0))

export const feeFor = (rules: TransferRules, price: Prisma.Decimal) =>
  rules.feeType === 'FIXED' ? new Prisma.Decimal(rules.feeValue) : price.mul(rules.feeValue).div(100).toDecimalPlaces(2)

export type Blocker = 'cancelled' | 'minPaid' | 'overdue' | 'charges' | 'cheques' | 'reschedule'

/** Everything that stops this deal from changing hands today. */
async function blockers(db: Prisma.TransactionClient, actor: AuthUser, dealId: string, rules: TransferRules) {
  const today = new Date(new Date().toISOString().slice(0, 10))
  const deal = await db.deal.findFirstOrThrow({
    where: { id: dealId, organizationId: actor.organizationId },
    select: {
      status: true, netSaleValue: true,
      payments: { where: { status: 'COMPLETED' }, select: { amount: true } },
      refunds: { where: { voidedAt: null }, select: { amount: true } },
      paymentPlan: { select: { installments: { where: { status: { not: 'CANCELLED' }, dueDate: { lt: today }, remainingAmount: { gt: 0 } }, select: { id: true } } } },
      unitCharges: { where: { voidedAt: null, paidAt: null, dueDate: { lte: today } }, select: { id: true } },
      // Cheques still in hand belong to the old buyer: cancel or replace them first.
      cheques: { where: { status: { in: ['RECEIVED', 'DEPOSITED', 'BOUNCED'] } }, select: { id: true } },
      rescheduleRequests: { where: { status: 'PENDING' }, select: { id: true } },
    },
  })
  const paid = sum(deal.payments).minus(sum(deal.refunds))
  const found: Blocker[] = []
  if (deal.status === 'CANCELLED') found.push('cancelled')
  if (paid.mul(100).lt(deal.netSaleValue.mul(rules.minPaidPct))) found.push('minPaid')
  if (rules.blockOverdue && deal.paymentPlan?.installments.length) found.push('overdue')
  if (rules.blockUnpaidCharges && deal.unitCharges.length) found.push('charges')
  if (deal.cheques.length) found.push('cheques')
  if (deal.rescheduleRequests.length) found.push('reschedule')
  return { blockers: found, fee: feeFor(rules, deal.netSaleValue) }
}

async function findDeal(db: Prisma.TransactionClient, actor: AuthUser, dealId: string) {
  const deal = await db.deal.findFirst({
    where: { id: dealId, organizationId: actor.organizationId, ...readScope(actor, actor.role === 'SALES_AGENT' ? { agentId: actor.id } : {}) },
    select: { customerId: true },
  })
  if (!deal) throw new TransferError('Deal not found', 404)
  return deal
}

export async function getTransfers(actor: AuthUser, dealId: string) {
  await findDeal(prisma, actor, dealId)
  const rules = await getRules(actor)
  const [state, history] = await Promise.all([
    blockers(prisma, actor, dealId, rules),
    prisma.unitTransfer.findMany({
      where: { dealId, organizationId: actor.organizationId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, status: true, fee: true, createdAt: true, decidedAt: true, fromCustomer: { select: { fullName: true } }, toCustomer: { select: { fullName: true } } },
    }),
  ])
  return { ...state, history }
}

export async function request(actor: AuthUser, dealId: string, toCustomerId: string) {
  const deal = await findDeal(prisma, actor, dealId)
  if (toCustomerId === deal.customerId) throw new TransferError('This client already owns the unit', 409)
  const buyer = await prisma.customer.findFirst({ where: { id: toCustomerId, organizationId: actor.organizationId }, select: { id: true } })
  if (!buyer) throw new TransferError('Client not found', 404)
  const state = await blockers(prisma, actor, dealId, await getRules(actor))
  if (state.blockers.includes('cancelled')) throw new TransferError('This deal is cancelled', 409)
  if (await prisma.unitTransfer.count({ where: { dealId, status: 'PENDING' } })) throw new TransferError('A transfer is already waiting for approval', 409)
  // The fee is fixed now, so a later rule change does not move it.
  const created = await prisma.unitTransfer.create({
    data: { organizationId: actor.organizationId, dealId, fromCustomerId: deal.customerId, toCustomerId, fee: state.fee, requestedById: actor.userId },
  })
  await writeAudit(prisma, actor, 'CREATE', 'unit-transfer', created.id)
  return { id: created.id }
}

export async function decide(actor: AuthUser, id: string, input: z.infer<typeof decideSchema>) {
  await prisma.$transaction(async (tx) => {
    const where = { id, organizationId: actor.organizationId, status: 'PENDING' }
    const transfer = await tx.unitTransfer.findFirst({ where })
    if (!transfer) throw new TransferError('This request is no longer waiting', 409)
    if (input.approve) {
      // Lock the deal so a cheque or payment cannot slip in between the checks and the change.
      await tx.$queryRaw`SELECT id FROM deals WHERE id = ${transfer.dealId} FOR UPDATE`
      const state = await blockers(tx, actor, transfer.dealId, await getRules(actor, tx))
      if (state.blockers.length) throw new TransferError('The deal no longer meets the transfer rules', 409)
      if (transfer.fee.gt(0) && !input.feeReference) throw new TransferError('Enter the receipt number of the transfer fee', 409)
      // Payments with no name on them stay with the owner who made them.
      await tx.payment.updateMany({ where: { dealId: transfer.dealId, customerId: null }, data: { customerId: transfer.fromCustomerId } })
      const moved = await tx.deal.updateMany({
        where: { id: transfer.dealId, organizationId: actor.organizationId, customerId: transfer.fromCustomerId },
        data: { customerId: transfer.toCustomerId },
      })
      if (!moved.count) throw new TransferError('The owner of this deal has changed', 409)
      await closeRequests(tx, transfer.dealId, 'DONE', 'RESALE')
    }
    const { count } = await tx.unitTransfer.updateMany({
      where,
      data: { status: input.approve ? 'APPROVED' : 'REJECTED', feeReference: input.feeReference || null, decidedById: actor.userId, decidedAt: new Date() },
    })
    if (!count) throw new TransferError('This request is no longer waiting', 409)
    await writeAudit(tx, actor, 'UPDATE', 'unit-transfer', id, undefined, { approved: input.approve })
  })
}
