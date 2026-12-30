import { DealStatus, InstallmentStatus, Prisma } from '@prisma/client'
import { z } from 'zod'
import { writeAudit } from '../../lib/audit.js'
import { collectionRules } from '../../lib/collection-rules.js'
import { isOwner } from '../../lib/permissions.js'
import { prisma } from '../../lib/prisma.js'
import type { AuthUser } from '../../types/auth.js'
import { ConflictError, ForbiddenError, lockDeal, NotFoundError } from './payment-plans.service.js'

export const createRescheduleSchema = z.object({
  dealId: z.string().cuid(),
  reason: z.string().trim().min(3).max(500),
  changes: z.array(z.object({
    installmentId: z.string().cuid(),
    dueDate: z.string().datetime(),
    amount: z.number().positive(),
  })).min(1).max(600),
})
export const listReschedulesSchema = z.object({ dealId: z.string().cuid().optional() })

interface Change { installmentId: string; oldDueDate: string; oldAmount: string; dueDate: string; amount: string }

const day = (d: Date) => d.toISOString().slice(0, 10)
const closed: InstallmentStatus[] = [InstallmentStatus.PAID, InstallmentStatus.CANCELLED]

export async function requestReschedule(actor: AuthUser, input: z.infer<typeof createRescheduleSchema>) {
  return prisma.$transaction(async (tx) => {
    const deal = await lockDeal(tx, input.dealId, actor.organizationId)
    if (deal.status === DealStatus.CANCELLED) throw new ConflictError('This deal is cancelled.')
    if (await tx.rescheduleRequest.count({ where: { dealId: deal.id, status: 'PENDING' } })) {
      throw new ConflictError('This deal already has a reschedule waiting for approval.')
    }

    const found = await tx.installment.findMany({
      where: { id: { in: input.changes.map((c) => c.installmentId) }, dealId: deal.id, organizationId: actor.organizationId },
    })
    if (found.length !== input.changes.length) throw new NotFoundError('Installment not found')

    const changes: Change[] = []
    let difference = new Prisma.Decimal(0)
    for (const c of input.changes) {
      const inst = found.find((i) => i.id === c.installmentId)!
      const amount = new Prisma.Decimal(c.amount).toDecimalPlaces(2)
      const dueDate = new Date(c.dueDate)
      const moved = day(dueDate) !== day(inst.dueDate)
      if (!moved && amount.equals(inst.amount)) continue
      if (closed.includes(inst.status)) throw new ConflictError('A paid or cancelled installment cannot be changed.')
      if (amount.lte(inst.paidAmount)) throw new ConflictError('An installment must stay above what is already paid on it.')
      if (moved && day(dueDate) < day(new Date())) throw new ConflictError('A new due date cannot be in the past.')
      difference = difference.plus(amount).minus(inst.amount)
      changes.push({
        installmentId: inst.id,
        oldDueDate: inst.dueDate.toISOString(), oldAmount: inst.amount.toFixed(2),
        dueDate: (moved ? dueDate : inst.dueDate).toISOString(), amount: amount.toFixed(2),
      })
    }
    if (!changes.length) throw new ConflictError('Nothing was changed.')
    if (!difference.isZero()) throw new ConflictError('The new amounts must add up to the same total as the old ones.')

    const request = await tx.rescheduleRequest.create({
      data: { organizationId: actor.organizationId, dealId: deal.id, reason: input.reason, changes: changes as unknown as Prisma.InputJsonValue, requestedById: actor.id },
    })
    await writeAudit(tx, actor, 'CREATE', 'RescheduleRequest', request.id, undefined, { dealId: deal.id, reason: input.reason })
    return request
  })
}

/** Requests still waiting. Decided ones stay in the table and the audit log. */
export async function listReschedules(actor: AuthUser, query: z.infer<typeof listReschedulesSchema>) {
  const data = await prisma.rescheduleRequest.findMany({
    where: { organizationId: actor.organizationId, status: 'PENDING', ...(query.dealId && { dealId: query.dealId }) },
    include: { deal: { select: { dealNumber: true, customer: { select: { fullName: true } } } } },
    orderBy: { createdAt: 'asc' },
    take: 100,
  })
  return { data }
}

export async function decideReschedule(actor: AuthUser, id: string, approve: boolean) {
  return prisma.$transaction(async (tx) => {
    const found = await tx.rescheduleRequest.findFirst({ where: { id, organizationId: actor.organizationId }, select: { dealId: true } })
    if (!found) throw new NotFoundError('Request not found')
    await lockDeal(tx, found.dealId, actor.organizationId)
    const request = await tx.rescheduleRequest.findUniqueOrThrow({ where: { id } })
    if (request.status !== 'PENDING') throw new ConflictError('This request was already decided.')

    // Whoever asked may always withdraw. Approving your own request is for the owner only.
    const own = request.requestedById === actor.id
    const roles = (actor.collections ?? collectionRules(null)).rescheduleApproverRoles
    const may = isOwner(actor.role) || (!approve && own) || (!own && (!roles.length || roles.includes(actor.role)))
    if (!may) throw new ForbiddenError('Your company has not given you this approval.')

    if (approve) {
      for (const c of request.changes as unknown as Change[]) {
        const inst = await tx.installment.findUniqueOrThrow({ where: { id: c.installmentId } })
        // Money received or an edit since the request means the approver would be agreeing to something else.
        if (closed.includes(inst.status) || !inst.amount.equals(c.oldAmount) || inst.dueDate.toISOString() !== c.oldDueDate || inst.paidAmount.gte(c.amount)) {
          throw new ConflictError('The installments changed after this request. Reject it and make a new one.')
        }
        const moved = c.dueDate !== c.oldDueDate
        await tx.installment.update({
          where: { id: inst.id },
          data: {
            dueDate: new Date(c.dueDate), amount: c.amount, remainingAmount: new Prisma.Decimal(c.amount).minus(inst.paidAmount),
            ...(moved && { status: inst.paidAmount.gt(0) ? InstallmentStatus.PARTIALLY_PAID : InstallmentStatus.UPCOMING, overdueDays: 0 }),
          },
        })
      }
    }

    const status = approve ? 'APPROVED' : 'REJECTED'
    await writeAudit(tx, actor, 'UPDATE', 'RescheduleRequest', id, { status: 'PENDING' }, { status })
    return tx.rescheduleRequest.update({ where: { id }, data: { status, decidedById: actor.id, decidedAt: new Date() } })
  })
}
