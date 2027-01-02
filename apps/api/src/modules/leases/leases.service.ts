import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { readScope } from '../../lib/sales-rules.js'
import { dueDates } from '../charges/charges.service.js'
import { closeRequests } from '../owner-requests/owner-requests.service.js'
import type { AuthUser } from '../../types/auth.js'

const STEP = { MONTHLY: 1, QUARTERLY: 3, YEARLY: 12 } as const
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d))
const money = z.string().trim().regex(/^\d{1,12}(\.\d{1,2})?$/)

export const leaseSchema = z.object({
  tenantId: z.string().min(1).max(40),
  startDate: day,
  months: z.coerce.number().int().min(1).max(120),
  frequency: z.enum(['MONTHLY', 'QUARTERLY', 'YEARLY']),
  rent: money.refine((v) => Number(v) > 0), // per payment, not per month
  deposit: money.default('0'),
  registryNumber: z.string().trim().max(100).default(''),
  noticeDays: z.coerce.number().int().min(0).max(365).default(90),
}).refine((l) => l.months % STEP[l.frequency] === 0, { message: 'The length must be a whole number of payment periods', path: ['months'] })
export const endSchema = z.object({ endDate: day })
export const depositSchema = z.object({ returned: money })
export const paySchema = z.object({ method: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'CARD']), reference: z.string().trim().max(100).default('') })

class LeaseError extends Error {
  constructor(message: string, readonly statusCode: number) { super(message); this.name = 'LeaseError' }
}

/** Rent is due at the start of each period; the lease ends the day before the next one would start. */
export function schedule(startDate: string, months: number, frequency: keyof typeof STEP) {
  const dates = dueDates(startDate, frequency, months / STEP[frequency])
  const after = dueDates(startDate, 'MONTHLY', months + 1)[months]!
  return { dates, endDate: new Date(after.getTime() - 86_400_000) }
}

/** Last day to give notice about renewing or changing the rent. */
export const noticeBy = (lease: { endDate: Date; noticeDays: number }) => new Date(lease.endDate.getTime() - lease.noticeDays * 86_400_000)

const ownDeals = (actor: AuthUser) => readScope(actor, actor.role === 'SALES_AGENT' ? { agentId: actor.id } : {})

async function findDeal(actor: AuthUser, dealId: string) {
  const deal = await prisma.deal.findFirst({
    where: { id: dealId, organizationId: actor.organizationId, ...ownDeals(actor) },
    select: { status: true, customerId: true },
  })
  if (!deal) throw new LeaseError('Deal not found', 404)
  return deal
}

export async function dealLeases(actor: AuthUser, dealId: string) {
  await findDeal(actor, dealId)
  const leases = await prisma.lease.findMany({
    where: { dealId, organizationId: actor.organizationId },
    orderBy: { startDate: 'desc' },
    include: { tenant: { select: { fullName: true, phone: true } }, dues: { where: { voidedAt: null }, orderBy: { dueDate: 'asc' } } },
  })
  return leases.map((l) => ({ ...l, noticeBy: noticeBy(l) }))
}

/** Leases not yet over: open, ended with a last day still ahead, or ended with rent unpaid. Soonest end first. */
export async function runningLeases(actor: AuthUser) {
  const today = new Date(new Date().toISOString().slice(0, 10))
  const leases = await prisma.lease.findMany({
    where: {
      organizationId: actor.organizationId, deal: ownDeals(actor),
      OR: [{ endedAt: null }, { endDate: { gte: today } }, { dues: { some: { paidAt: null, voidedAt: null } } }],
    },
    orderBy: { endDate: 'asc' },
    take: 200,
    select: {
      id: true, dealId: true, endDate: true, endedAt: true, noticeDays: true, rent: true,
      tenant: { select: { fullName: true, phone: true } },
      deal: { select: { unit: { select: { unitNumber: true, project: { select: { name: true } } } } } },
      dues: { where: { voidedAt: null, paidAt: null, dueDate: { lt: today } }, select: { amount: true } },
    },
  })
  return leases.map(({ dues, ...l }) => ({
    ...l, noticeBy: noticeBy(l), overdue: dues.reduce((t, d) => t.plus(d.amount), new Prisma.Decimal(0)),
  }))
}

export async function createLease(actor: AuthUser, dealId: string, input: z.infer<typeof leaseSchema>) {
  const deal = await findDeal(actor, dealId)
  if (deal.status === 'CANCELLED') throw new LeaseError('This deal is cancelled', 409)
  if (input.tenantId === deal.customerId) throw new LeaseError('The owner cannot be the tenant', 409)
  const tenant = await prisma.customer.findFirst({ where: { id: input.tenantId, organizationId: actor.organizationId }, select: { id: true } })
  if (!tenant) throw new LeaseError('Client not found', 404)
  const { dates, endDate } = schedule(input.startDate, input.months, input.frequency)
  const { organizationId } = actor
  return prisma.$transaction(async (tx) => {
    // Locked so two requests cannot both pass the overlap check.
    await tx.$queryRaw`SELECT id FROM deals WHERE id = ${dealId} FOR UPDATE`
    const clash = await tx.lease.count({
      where: { dealId, organizationId, OR: [{ endedAt: null }, { endDate: { gte: new Date(input.startDate) } }] },
    })
    if (clash) throw new LeaseError('This unit already has a lease for that time. End it first.', 409)
    const lease = await tx.lease.create({
      data: {
        organizationId, dealId, tenantId: input.tenantId, startDate: new Date(input.startDate), endDate,
        rent: input.rent, frequency: input.frequency, deposit: input.deposit,
        registryNumber: input.registryNumber || null, noticeDays: input.noticeDays,
        dues: { create: dates.map((dueDate) => ({ organizationId, dueDate, amount: input.rent })) },
      },
      select: { id: true },
    })
    await closeRequests(tx, dealId, 'DONE', 'RENT')
    await writeAudit(tx, actor, 'CREATE', 'lease', lease.id, undefined, input)
    return lease
  })
}

/** A cancelled sale ends its leases today. Rent already due stays owed; later rent is cancelled. */
export async function closeLeases(tx: Prisma.TransactionClient, organizationId: string, dealId: string) {
  const today = new Date(new Date().toISOString().slice(0, 10))
  await tx.rentDue.updateMany({ where: { organizationId, lease: { dealId }, paidAt: null, voidedAt: null, dueDate: { gt: today } }, data: { voidedAt: new Date() } })
  await tx.lease.updateMany({ where: { organizationId, dealId, OR: [{ endedAt: null }, { endDate: { gt: today } }] }, data: { endedAt: new Date(), endDate: today } })
}

/** Ends a lease on its last day or earlier. Unpaid rent for later periods is cancelled. */
export async function endLease(actor: AuthUser, id: string, endDate: string) {
  const where = { id, organizationId: actor.organizationId, endedAt: null }
  const lease = await prisma.lease.findFirst({ where })
  if (!lease) throw new LeaseError('This lease is not running', 409)
  const last = new Date(endDate)
  if (last < lease.startDate || last > lease.endDate) throw new LeaseError('The last day must fall inside the lease', 409)
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.lease.updateMany({ where, data: { endedAt: new Date(), endDate: last } })
    if (!count) throw new LeaseError('This lease is not running', 409)
    await tx.rentDue.updateMany({ where: { leaseId: id, paidAt: null, voidedAt: null, dueDate: { gt: last } }, data: { voidedAt: new Date() } })
    await writeAudit(tx, actor, 'UPDATE', 'lease', id, { endDate: lease.endDate.toISOString() }, { endDate })
  })
}

/** What the tenant got back once the lease was over. Saving again corrects it; the audit log keeps both. */
export async function returnDeposit(actor: AuthUser, id: string, returned: string) {
  const lease = await prisma.lease.findFirst({ where: { id, organizationId: actor.organizationId, deal: ownDeals(actor) } })
  if (!lease) throw new LeaseError('Lease not found', 404)
  if (!lease.endedAt) throw new LeaseError('End the lease first', 409)
  if (new Prisma.Decimal(returned).gt(lease.deposit)) throw new LeaseError('This is more than the deposit', 409)
  await prisma.lease.update({ where: { id }, data: { depositReturned: returned } })
  await writeAudit(prisma, actor, 'UPDATE', 'lease', id,
    { depositReturned: lease.depositReturned?.toString() ?? null }, { depositReturned: returned })
}

// Conditional updates, so a double click records one payment.
export async function payRent(actor: AuthUser, dueId: string, input: z.infer<typeof paySchema>) {
  const { count } = await prisma.rentDue.updateMany({
    where: { id: dueId, organizationId: actor.organizationId, paidAt: null, voidedAt: null },
    data: { paidAt: new Date(), paidMethod: input.method, reference: input.reference || null },
  })
  if (!count) throw new LeaseError('This rent is already paid or cancelled', 409)
  await writeAudit(prisma, actor, 'UPDATE', 'rent', dueId, undefined, { paid: true, ...input })
}

export async function undoRent(actor: AuthUser, dueId: string) {
  const where = { id: dueId, organizationId: actor.organizationId, paidAt: { not: null }, voidedAt: null }
  const due = await prisma.rentDue.findFirst({ where })
  if (!due) throw new LeaseError('There is no payment to undo', 409)
  const { count } = await prisma.rentDue.updateMany({ where, data: { paidAt: null, paidMethod: null, reference: null } })
  if (!count) throw new LeaseError('There is no payment to undo', 409)
  await writeAudit(prisma, actor, 'UPDATE', 'rent', dueId,
    { paidAt: due.paidAt!.toISOString(), method: due.paidMethod, reference: due.reference }, { paid: false })
}
