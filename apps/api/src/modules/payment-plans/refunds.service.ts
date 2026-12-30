import { DealStatus, PaymentStatus, Prisma } from '@prisma/client'
import { z } from 'zod'
import { writeAudit } from '../../lib/audit.js'
import { prisma } from '../../lib/prisma.js'
import type { AuthUser } from '../../types/auth.js'
import { PAYMENT_METHODS } from './payment-plans.schema.js'
import { ConflictError, lockDeal, NotFoundError } from './payment-plans.service.js'

export const createRefundSchema = z.object({
  dealId: z.string().cuid(),
  amount: z.number().positive(),
  method: z.enum(PAYMENT_METHODS),
  referenceNumber: z.string().trim().max(100).optional(),
  reason: z.string().trim().min(3).max(500),
  paidAt: z.string().datetime(),
})

/** What the buyer has paid on a deal and not had back. */
export async function refundable(tx: Prisma.TransactionClient, dealId: string) {
  const [paid, back] = await Promise.all([
    tx.payment.aggregate({ where: { dealId, status: PaymentStatus.COMPLETED }, _sum: { amount: true } }),
    tx.refund.aggregate({ where: { dealId, voidedAt: null }, _sum: { amount: true } }),
  ])
  return new Prisma.Decimal(paid._sum.amount ?? 0).minus(back._sum.amount ?? 0)
}

export async function recordRefund(actor: AuthUser, input: z.infer<typeof createRefundSchema>) {
  return prisma.$transaction(async (tx) => {
    const deal = await lockDeal(tx, input.dealId, actor.organizationId)
    if (deal.status !== DealStatus.CANCELLED) throw new ConflictError('Cancel the deal before paying money back.')
    if (new Prisma.Decimal(input.amount).toDecimalPlaces(2).gt(await refundable(tx, deal.id))) {
      throw new ConflictError('A refund cannot be more than the buyer has paid.')
    }
    const refund = await tx.refund.create({
      data: { ...input, paidAt: new Date(input.paidAt), organizationId: actor.organizationId, createdById: actor.id },
    })
    await writeAudit(tx, actor, 'CREATE', 'Refund', refund.id, undefined, { dealId: deal.id, amount: input.amount, reason: input.reason })
    return refund
  })
}

export async function voidRefund(actor: AuthUser, id: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const found = await tx.refund.findFirst({ where: { id, organizationId: actor.organizationId }, select: { dealId: true } })
    if (!found) throw new NotFoundError('Refund not found')
    await lockDeal(tx, found.dealId, actor.organizationId)
    const { count } = await tx.refund.updateMany({ where: { id, voidedAt: null }, data: { voidedAt: new Date(), voidReason: reason } })
    if (!count) throw new ConflictError('This refund was already reversed.')
    await writeAudit(tx, actor, 'UPDATE', 'Refund', id, undefined, { voided: true, reason })
    return tx.refund.findUniqueOrThrow({ where: { id } })
  })
}
