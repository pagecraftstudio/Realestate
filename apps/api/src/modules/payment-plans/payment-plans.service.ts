import { prisma } from '../../lib/prisma.js'
import { can } from '../../lib/rbac.js'
import { isOwner } from '../../lib/permissions.js'
import { refundable } from './refunds.service.js'
import { DealStatus, InstallmentStatus, PaymentStatus, Prisma, UnitStatus, UserRole } from '@prisma/client'
import type { AuthUser } from '../../types/auth.js'
import { writeAudit } from '../../lib/audit.js'
import type {
  CreatePaymentPlanInput,
  UpdatePaymentPlanInput,
  UpdateInstallmentInput,
  ListInstallmentsQuery,
  RecordPaymentInput,
  ListPaymentsQuery,
} from './payment-plans.schema.js'

// ─── Errors ───────────────────────────────────────────────────────────────────

export class NotFoundError extends Error {
  readonly statusCode = 404
  constructor(msg: string) { super(msg); this.name = 'NotFoundError' }
}

export class ForbiddenError extends Error {
  readonly statusCode = 403
  constructor(msg: string) { super(msg); this.name = 'ForbiddenError' }
}

export class ConflictError extends Error {
  readonly statusCode = 409
  constructor(msg: string) { super(msg); this.name = 'ConflictError' }
}

export class ValidationError extends Error {
  readonly statusCode = 422
  constructor(msg: string) { super(msg); this.name = 'ValidationError' }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

import { collectionRules, lateFee } from '../../lib/collection-rules.js'
/** 31 January + 1 month is the end of February, not 3 March. */
function addMonths(date: Date, months: number): Date {
  const d = new Date(date)
  d.setUTCMonth(d.getUTCMonth() + months)
  if (d.getUTCDate() !== date.getUTCDate()) d.setUTCDate(0)
  return d
}

/**
 * Generate installment schedule from payment plan params.
 * Down payment + installments + optional handover = totalAmount.
 */
function generateInstallmentDates(
  startDate: Date,
  count: number,
  frequencyMonths: number,
): Date[] {
  const dates: Date[] = []
  for (let i = 0; i < count; i++) {
    dates.push(addMonths(startDate, i * frequencyMonths))
  }
  return dates
}

// ─── Selects ──────────────────────────────────────────────────────────────────

function planSelect() {
  return {
    id: true,
    dealId: true,
    organizationId: true,
    totalAmount: true,
    downPayment: true,
    remainingAmount: true,
    installmentCount: true,
    installmentAmount: true,
    handoverAmount: true,
    frequencyMonths: true,
    startDate: true,
    notes: true,
    createdAt: true,
    updatedAt: true,
    deal: {
      select: {
        id: true, dealNumber: true, status: true,
        customer: { select: { id: true, fullName: true } },
        unit: { select: { id: true, unitNumber: true } },
      },
    },
    installments: {
      select: {
        id: true, dueDate: true, amount: true, paidAmount: true,
        remainingAmount: true, status: true, paidAt: true, overdueDays: true, notes: true,
      },
      orderBy: { dueDate: 'asc' as const },
    },
  } satisfies Prisma.PaymentPlanSelect
}

function installmentSelect() {
  return {
    id: true,
    paymentPlanId: true,
    dealId: true,
    organizationId: true,
    dueDate: true,
    amount: true,
    paidAmount: true,
    remainingAmount: true,
    status: true,
    paidAt: true,
    overdueDays: true,
    notes: true,
    createdAt: true,
    updatedAt: true,
    payments: {
      select: {
        id: true, amount: true, method: true, status: true,
        referenceNumber: true, receiptUrl: true, paidAt: true,
      },
      orderBy: { paidAt: 'desc' as const },
    },
  } satisfies Prisma.InstallmentSelect
}

function paymentSelect() {
  return {
    id: true,
    organizationId: true,
    dealId: true,
    installmentId: true,
    customerId: true,
    amount: true,
    currency: true,
    method: true,
    status: true,
    referenceNumber: true,
    receiptUrl: true,
    paidAt: true,
    notes: true,
    createdAt: true,
    updatedAt: true,
    deal: { select: { id: true, dealNumber: true, customer: { select: { fullName: true } }, unit: { select: { unitNumber: true, project: { select: { name: true } } } } } },
    installment: { select: { id: true, dueDate: true, amount: true } },
  } satisfies Prisma.PaymentSelect
}

// ─── Payment Plan ─────────────────────────────────────────────────────────────

export async function createPaymentPlan(
  actor: AuthUser,
  input: CreatePaymentPlanInput,
) {
  // Verify deal exists + org
  const deal = await prisma.deal.findFirst({
    where: { id: input.dealId, organizationId: actor.organizationId },
    select: { id: true, status: true, netSaleValue: true, customerId: true },
  })
  if (!deal) throw new NotFoundError('Deal not found')

  if (
    deal.status === DealStatus.CANCELLED ||
    deal.status === DealStatus.COMPLETED
  ) {
    throw new ConflictError(`Deal is ${deal.status}; cannot create payment plan`)
  }

  // Only one payment plan per deal
  const existing = await prisma.paymentPlan.findUnique({
    where: { dealId: input.dealId },
    select: { id: true },
  })
  if (existing) throw new ConflictError('Payment plan already exists for this deal')

  // Money stays Decimal; the last installment absorbs the rounding remainder.
  const total     = new Prisma.Decimal(input.totalAmount).toDecimalPlaces(2)
  const down      = new Prisma.Decimal(input.downPayment).toDecimalPlaces(2)
  const handover  = new Prisma.Decimal(input.handoverAmount ?? 0).toDecimalPlaces(2)
  const remaining = total.minus(down).minus(handover)

  if (remaining.lte(0)) {
    throw new ValidationError(
      'downPayment + handoverAmount must be less than totalAmount',
    )
  }
  if (input.fullSchedule && !total.equals(deal.netSaleValue)) {
    throw new ValidationError('The plan total must equal the sale price of the deal')
  }

  const count = input.installmentCount
  const instAmount = remaining.dividedBy(count).toDecimalPlaces(2, Prisma.Decimal.ROUND_DOWN)
  const lastAmount = remaining.minus(instAmount.times(count - 1))

  const startDate = new Date(input.startDate)
  const dates = generateInstallmentDates(
    startDate,
    input.installmentCount,
    input.frequencyMonths,
  )

  // Create plan + installments in transaction
  const plan = await prisma.$transaction(async (tx) => {
    // shortcut: money recorded before the schedule is not allocated onto it; allocate when a company needs that.
    await lockDeal(tx, input.dealId, actor.organizationId)
    if ((await paidTotal(tx, input.dealId)).gt(0)) {
      throw new ConflictError('This deal already has payments. Reverse them, add the schedule, then record them again.')
    }

    const p = await tx.paymentPlan.create({
      data: {
        dealId:           input.dealId,
        organizationId:   actor.organizationId,
        totalAmount:      total,
        downPayment:      down,
        remainingAmount:  remaining,
        installmentCount: input.installmentCount,
        installmentAmount: instAmount,
        handoverAmount:   handover,
        frequencyMonths:  input.frequencyMonths,
        startDate,
        notes:            input.notes ?? null,
      },
      select: { id: true },
    })

    // shortcut: handover falls one interval after the last installment; add its own date field when a company asks.
    const rows = [
      { dueDate: new Date(Math.min(Date.now(), startDate.getTime())), amount: input.fullSchedule ? down : new Prisma.Decimal(0) },
      ...dates.map((dueDate, i) => ({ dueDate, amount: i === count - 1 ? lastAmount : instAmount })),
      { dueDate: addMonths(startDate, count * input.frequencyMonths), amount: input.fullSchedule ? handover : new Prisma.Decimal(0) },
    ].filter((row) => row.amount.gt(0))

    await tx.installment.createMany({
      data: rows.map((row) => ({
        paymentPlanId:   p.id,
        dealId:          input.dealId,
        organizationId:  actor.organizationId,
        dueDate:         row.dueDate,
        amount:          row.amount,
        remainingAmount: row.amount,
        status:          InstallmentStatus.UPCOMING,
      })),
    })

    return p
  })

  return prisma.paymentPlan.findUnique({
    where: { id: plan.id },
    select: planSelect(),
  })
}

export async function getPaymentPlan(actor: AuthUser, dealId: string) {
  const plan = await prisma.paymentPlan.findFirst({
    where: { dealId, organizationId: actor.organizationId },
    select: planSelect(),
  })
  if (!plan) throw new NotFoundError('Payment plan not found for this deal')
  return plan
}

export async function updatePaymentPlan(
  actor: AuthUser,
  planId: string,
  input: UpdatePaymentPlanInput,
) {
  const plan = await prisma.paymentPlan.findFirst({
    where: { id: planId, organizationId: actor.organizationId },
    select: { id: true },
  })
  if (!plan) throw new NotFoundError('Payment plan not found')

  if (!can(actor, 'payment-plans', 'manage')) {
    throw new ForbiddenError('Insufficient permissions')
  }

  return prisma.paymentPlan.update({
    where: { id: planId },
    data: input,
    select: planSelect(),
  })
}

// ─── Installments ─────────────────────────────────────────────────────────────

export async function listInstallments(
  actor: AuthUser,
  query: ListInstallmentsQuery,
) {
  const where: Record<string, unknown> = { organizationId: actor.organizationId }
  if (query.dealId) where['dealId'] = query.dealId
  if (query.status) where['status'] = query.status

  const skip = (query.page - 1) * query.limit
  const [items, total] = await Promise.all([
    prisma.installment.findMany({
      where,
      select: {
        ...installmentSelect(),
        paymentPlan: {
          select: { deal: { select: { dealNumber: true } }, installments: { select: { id: true }, orderBy: { dueDate: 'asc' } } },
        },
      },
      orderBy: { dueDate: 'asc' },
      skip,
      take: query.limit,
    }),
    prisma.installment.count({ where }),
  ])

  const rules = actor.collections ?? collectionRules(null)
  const today = Math.floor(Date.now() / 86_400_000)
  const data = items.map(({ paymentPlan, ...i }) => ({
    ...i,
    lateFee: i.status === InstallmentStatus.PAID || i.status === InstallmentStatus.CANCELLED
      ? 0
      : lateFee(rules, Number(i.remainingAmount), today - Math.floor(i.dueDate.getTime() / 86_400_000)),
    dealNumber: paymentPlan.deal?.dealNumber,
    installmentNumber: paymentPlan.installments.findIndex((p) => p.id === i.id) + 1,
  }))
  return { data, total, page: query.page, limit: query.limit }
}

export async function getInstallment(actor: AuthUser, id: string) {
  const inst = await prisma.installment.findFirst({
    where: { id, organizationId: actor.organizationId },
    select: installmentSelect(),
  })
  if (!inst) throw new NotFoundError('Installment not found')
  return inst
}

export async function updateInstallment(
  actor: AuthUser,
  id: string,
  input: UpdateInstallmentInput,
) {
  const inst = await prisma.installment.findFirst({
    where: { id, organizationId: actor.organizationId },
    select: { id: true, status: true, paidAmount: true },
  })
  if (!inst) throw new NotFoundError('Installment not found')

  if (!can(actor, 'installments', 'manage')) {
    throw new ForbiddenError('Insufficient permissions')
  }
  if ((input.dueDate || input.amount || input.status) && !isOwner(actor.role)) {
    throw new ForbiddenError('Ask for a reschedule to change what is due.')
  }

  if (inst.status === InstallmentStatus.PAID) {
    throw new ConflictError('Cannot modify a fully paid installment')
  }

  return prisma.installment.update({
    where: { id },
    data: { ...input, ...(input.amount && { remainingAmount: new Prisma.Decimal(input.amount).minus(inst.paidAmount) }) },
    select: installmentSelect(),
  })
}

/**
 * Marks every unpaid installment past its due day, plus the company's grace days, as OVERDUE.
 * Run daily by cron. Raw SQL so updatedAt is left alone: import undo reads it to mean "edited by a person".
 */
export async function markOverdue() {
  // A longer grace period than before takes the mark off again.
  await prisma.$executeRaw`
    UPDATE installments i
    SET status = (CASE WHEN i.paid_amount > 0 THEN 'PARTIALLY_PAID' ELSE 'UPCOMING' END)::installment_status_enum, overdue_days = 0
    FROM organizations o
    WHERE o.id = i.organization_id AND i.status = 'OVERDUE'
      AND i.due_date::date >= (now() AT TIME ZONE 'UTC')::date - COALESCE((o.settings->'collections'->>'graceDays')::int, 0)
      AND COALESCE((o.settings->'collections'->>'graceDays')::int, 0) > 0`
  return prisma.$executeRaw`
    UPDATE installments i
    SET status = 'OVERDUE', overdue_days = (now() AT TIME ZONE 'UTC')::date - i.due_date::date
    FROM organizations o
    WHERE o.id = i.organization_id AND i.status IN ('UPCOMING', 'DUE', 'PARTIALLY_PAID', 'OVERDUE')
      AND i.due_date::date < (now() AT TIME ZONE 'UTC')::date - COALESCE((o.settings->'collections'->>'graceDays')::int, 0)`
}

// ─── Payments ─────────────────────────────────────────────────────────────────

/** All money movement on a deal takes this row lock, so it runs one request at a time. */
export async function lockDeal(tx: Prisma.TransactionClient, dealId: string, orgId: string) {
  await tx.$queryRaw`SELECT id FROM deals WHERE id = ${dealId} FOR UPDATE`
  const deal = await tx.deal.findFirst({
    where: { id: dealId, organizationId: orgId },
    select: {
      id: true, status: true, customerId: true, unitId: true, netSaleValue: true,
      paymentPlan: { select: { totalAmount: true } },
    },
  })
  if (!deal) throw new NotFoundError('Deal not found')
  return deal
}

export async function paidTotal(tx: Prisma.TransactionClient, dealId: string) {
  const sum = await tx.payment.aggregate({
    where: { dealId, status: PaymentStatus.COMPLETED },
    _sum: { amount: true },
  })
  return sum._sum.amount ?? new Prisma.Decimal(0)
}

/**
 * Record a payment atomically. With an idempotency key (unique per organization,
 * kept as long as the payment) a retry returns the original payment unchanged.
 */
export async function recordPayment(actor: AuthUser, input: RecordPaymentInput) {
  return prisma.$transaction(async (tx) => {
    const deal = await lockDeal(tx, input.dealId, actor.organizationId)
    return input.spread ? spreadPayment(tx, actor, deal, input) : applyPayment(tx, actor, deal, input)
  })
}

/**
 * One receipt over several installments: the chosen one first, then the oldest unpaid.
 * One payment row per installment, so each stays traceable. Anything left is recorded on the deal.
 * shortcut: voiding is per row; add a whole-receipt void when receipts get their own record.
 */
async function spreadPayment(
  tx: Prisma.TransactionClient,
  actor: AuthUser,
  deal: Awaited<ReturnType<typeof lockDeal>>,
  input: RecordPaymentInput,
) {
  const key = input.idempotencyKey
  if (key) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${actor.organizationId + ':' + key}))`
    const prior = await tx.payment.findMany({
      where: { organizationId: actor.organizationId, idempotencyKey: { startsWith: `${key}:` } },
      select: paymentSelect(),
    })
    if (prior.length) {
      const total = prior.reduce((sum, p) => sum.plus(p.amount), new Prisma.Decimal(0))
      if (!prior.every((p) => p.dealId === deal.id) || !total.equals(input.amount)) {
        throw new ConflictError('Idempotency key was already used for a different payment')
      }
      return prior[0]!
    }
  }

  const open = await tx.installment.findMany({
    where: {
      dealId: deal.id, organizationId: actor.organizationId,
      status: { notIn: [InstallmentStatus.PAID, InstallmentStatus.CANCELLED] },
    },
    select: { id: true, amount: true, paidAmount: true },
    orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
  })
  if (input.installmentId) {
    const i = open.findIndex((x) => x.id === input.installmentId)
    if (i < 0) throw new NotFoundError('Installment not found')
    open.unshift(...open.splice(i, 1))
  }

  const parts: { installmentId?: string; amount: Prisma.Decimal }[] = []
  let left = new Prisma.Decimal(input.amount)
  for (const inst of open) {
    const owed = inst.amount.minus(inst.paidAmount)
    const amount = left.gt(owed) ? owed : left
    if (amount.gt(0)) parts.push({ installmentId: inst.id, amount })
    left = left.minus(amount)
  }
  if (left.gt(0)) parts.push({ amount: left })

  let first: Awaited<ReturnType<typeof applyPayment>> | undefined
  for (const [n, part] of parts.entries()) {
    const payment = await applyPayment(tx, actor, deal, {
      ...input,
      installmentId: part.installmentId,
      amount: part.amount.toNumber(),
      idempotencyKey: key && `${key}:${n}`,
    })
    first ??= payment
  }
  return first!
}

/** The body of a payment. The caller holds the deal lock. */
export async function applyPayment(
  tx: Prisma.TransactionClient,
  actor: AuthUser,
  deal: Awaited<ReturnType<typeof lockDeal>>,
  input: RecordPaymentInput,
) {
    const amount = new Prisma.Decimal(input.amount)

    if (input.idempotencyKey) {
      // Serialises retries that reuse a key across different deals.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${actor.organizationId + ':' + input.idempotencyKey}))`
      const prior = await tx.payment.findFirst({
        where: { organizationId: actor.organizationId, idempotencyKey: input.idempotencyKey },
        select: paymentSelect(),
      })
      if (prior) {
        const same = prior.dealId === input.dealId &&
          prior.installmentId === (input.installmentId ?? null) &&
          amount.equals(prior.amount)
        if (!same) throw new ConflictError('Idempotency key was already used for a different payment')
        return prior
      }
    }

    if (deal.status === DealStatus.CANCELLED) {
      throw new ConflictError('Cannot record payment on a cancelled deal')
    }

    const due = deal.paymentPlan?.totalAmount ?? deal.netSaleValue
    if ((await paidTotal(tx, deal.id)).plus(amount).gt(due)) {
      throw new ConflictError('Payment exceeds the outstanding balance of this deal')
    }

    const installment = input.installmentId
      ? await tx.installment.findFirst({
          where: { id: input.installmentId, dealId: input.dealId, organizationId: actor.organizationId },
          select: { id: true, amount: true, paidAmount: true, status: true },
        })
      : null
    if (input.installmentId) {
      if (!installment) throw new NotFoundError('Installment not found')
      if (installment.status === InstallmentStatus.PAID) {
        throw new ConflictError('Installment is already fully paid')
      }
      if (installment.status === InstallmentStatus.CANCELLED) {
        throw new ConflictError('Installment is cancelled')
      }
      if (amount.gt(installment.amount.minus(installment.paidAmount))) {
        throw new ConflictError('Payment exceeds the remaining balance of this installment')
      }
    }

    const org = await tx.organization.findUniqueOrThrow({
      where: { id: actor.organizationId },
      select: { currency: true },
    })

    const payment = await tx.payment.create({
      data: {
        organizationId:  actor.organizationId,
        dealId:          input.dealId,
        installmentId:   input.installmentId ?? null,
        customerId:      deal.customerId,
        amount,
        currency:        org.currency,
        method:          input.method,
        status:          PaymentStatus.COMPLETED,
        idempotencyKey:  input.idempotencyKey ?? null,
        referenceNumber: input.referenceNumber ?? null,
        receiptUrl:      input.receiptUrl ?? null,
        paidAt:          new Date(input.paidAt),
        notes:           input.notes ?? null,
      },
      select: paymentSelect(),
    })

    if (installment) {
      const newPaid      = installment.paidAmount.plus(amount)
      const newRemaining = installment.amount.minus(newPaid)
      const settled      = newRemaining.isZero()
      await tx.installment.update({
        where: { id: installment.id },
        data: {
          paidAmount:      newPaid,
          remainingAmount: newRemaining,
          status:          settled ? InstallmentStatus.PAID : InstallmentStatus.PARTIALLY_PAID,
          paidAt:          settled ? new Date(input.paidAt) : null,
          overdueDays:     settled ? 0 : undefined,
        },
      })
    }

    await completeDealIfPaid(tx, deal)
    await writeAudit(tx, actor, 'CREATE', 'Payment', payment.id, undefined, {
      dealId: input.dealId, amount: amount.toFixed(2), currency: org.currency,
    })

    return payment
}

/**
 * A planned deal completes only when the whole plan total has been received
 * (down payment and handover included), not merely the installments.
 */
async function completeDealIfPaid(
  tx: Prisma.TransactionClient,
  deal: Awaited<ReturnType<typeof lockDeal>>,
) {
  if (!deal.paymentPlan || deal.status === DealStatus.COMPLETED) return
  if ((await paidTotal(tx, deal.id)).lt(deal.paymentPlan.totalAmount)) return

  await tx.deal.update({
    where: { id: deal.id },
    data: { status: DealStatus.COMPLETED, closingDate: new Date() },
  })
  await tx.unit.update({ where: { id: deal.unitId }, data: { status: UnitStatus.SOLD } })
}

export async function listPayments(actor: AuthUser, query: ListPaymentsQuery) {
  const where: Record<string, unknown> = { organizationId: actor.organizationId }
  if (query.dealId) where['dealId'] = query.dealId
  if (query.installmentId) where['installmentId'] = query.installmentId
  if (query.status) where['status'] = query.status
  if (query.method) where['method'] = query.method
  if (query.from || query.to) {
    where['paidAt'] = {
      ...(query.from && { gte: new Date(`${query.from}T00:00:00Z`) }),
      ...(query.to && { lte: new Date(`${query.to}T23:59:59.999Z`) }),
    }
  }

  const skip = (query.page - 1) * query.limit
  const [items, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      select: paymentSelect(),
      orderBy: { paidAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.payment.count({ where }),
  ])

  return { data: items, total, page: query.page, limit: query.limit }
}

export async function getPayment(actor: AuthUser, id: string) {
  const p = await prisma.payment.findFirst({
    where: { id, organizationId: actor.organizationId },
    select: paymentSelect(),
  })
  if (!p) throw new NotFoundError('Payment not found')
  // A receipt names whoever paid, who may no longer own the unit.
  const payer = p.customerId
    ? await prisma.customer.findFirst({ where: { id: p.customerId, organizationId: actor.organizationId }, select: { fullName: true } })
    : null
  return { ...p, payer: payer?.fullName ?? null }
}

/** Reverse a payment. The row is kept (REFUNDED) and the reason appended to it. */
export async function voidPayment(actor: AuthUser, id: string, reason: string) {
  if (!can(actor, 'payments', 'manage')) {
    throw new ForbiddenError('Insufficient permissions')
  }

  return prisma.$transaction(async (tx) => {
    const found = await tx.payment.findFirst({
      where: { id, organizationId: actor.organizationId },
      select: { dealId: true },
    })
    if (!found) throw new NotFoundError('Payment not found')
    const deal = await lockDeal(tx, found.dealId, actor.organizationId)

    // Re-read under the lock so two voids cannot both reverse the balance.
    const payment = await tx.payment.findUniqueOrThrow({
      where: { id },
      select: { status: true, amount: true, installmentId: true, notes: true },
    })
    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new ConflictError('Only COMPLETED payments can be voided')
    }
    if (deal.status === DealStatus.CANCELLED && payment.amount.gt(await refundable(tx, found.dealId))) {
      throw new ConflictError('This money was already refunded. Reverse the refund first.')
    }

    const updated = await tx.payment.update({
      where: { id },
      data: {
        status: PaymentStatus.REFUNDED,
        notes: `${payment.notes ? payment.notes + '\n' : ''}VOIDED: ${reason}`,
      },
      select: paymentSelect(),
    })

    // A voided cheque payment puts the cheque back at the bank, to be cleared or bounced.
    await tx.cheque.updateMany({ where: { paymentId: id }, data: { status: 'DEPOSITED', paymentId: null, clearedAt: null } })

    if (payment.installmentId) {
      const inst = await tx.installment.findUniqueOrThrow({
        where: { id: payment.installmentId },
        select: { paidAmount: true, amount: true },
      })
      const newPaid = Prisma.Decimal.max(0, inst.paidAmount.minus(payment.amount))
      await tx.installment.update({
        where: { id: payment.installmentId },
        data: {
          paidAmount:      newPaid,
          remainingAmount: inst.amount.minus(newPaid),
          // A cancelled deal owes nothing, so its installments stay closed.
          status: deal.status === DealStatus.CANCELLED ? InstallmentStatus.CANCELLED
            : newPaid.isZero() ? InstallmentStatus.UPCOMING : InstallmentStatus.PARTIALLY_PAID,
          paidAt: null,
        },
      })
    }

    // Reopen a deal that this payment had completed.
    if (deal.status === DealStatus.COMPLETED && deal.paymentPlan &&
        (await paidTotal(tx, deal.id)).lt(deal.paymentPlan.totalAmount)) {
      await tx.deal.update({
        where: { id: deal.id },
        data: { status: DealStatus.PARTIALLY_PAID, closingDate: null },
      })
      await tx.unit.update({ where: { id: deal.unitId }, data: { status: UnitStatus.CONTRACTED } })
    }

    await writeAudit(tx, actor, 'UPDATE', 'Payment', id, { status: 'COMPLETED' }, { status: 'REFUNDED', reason })

    return updated
  })
}
