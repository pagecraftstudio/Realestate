import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { readScope } from '../../lib/sales-rules.js'
import type { AuthUser } from '../../types/auth.js'

export const METHODS = ['FIXED', 'PER_METER', 'PERCENT'] as const
export const FREQUENCIES = ['ONCE', 'MONTHLY', 'QUARTERLY', 'YEARLY'] as const
const MONTHS = { ONCE: 0, MONTHLY: 1, QUARTERLY: 3, YEARLY: 12 } as const
const money = z.string().trim().regex(/^\d{1,12}(\.\d{1,2})?$/).refine((v) => Number(v) > 0)

export const typeSchema = z.object({
  name: z.string().trim().min(2).max(100), method: z.enum(METHODS), value: money, frequency: z.enum(FREQUENCIES),
}).refine((t) => t.method !== 'PERCENT' || Number(t.value) <= 100, { message: 'A percentage cannot exceed 100', path: ['value'] })
export const billSchema = z.object({
  typeId: z.string().max(40),
  firstDue: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => new Date(d).toISOString().startsWith(d)),
  count: z.coerce.number().int().min(1).max(60).default(1),
  amount: money.optional(), // replaces the calculated amount for this unit
})
export const paySchema = z.object({ method: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'CARD']), reference: z.string().trim().max(100).default('') })

class ChargeError extends Error {
  constructor(message: string, readonly statusCode: number) { super(message); this.name = 'ChargeError' }
}

export function chargeAmount(type: { method: string; value: Prisma.Decimal }, unitArea: Prisma.Decimal | null, price: Prisma.Decimal) {
  if (type.method === 'FIXED') return type.value
  if (type.method === 'PERCENT') return price.mul(type.value).div(100).toDecimalPlaces(2)
  if (!unitArea?.gt(0)) throw new ChargeError('This unit has no area saved', 409)
  return unitArea.mul(type.value).toDecimalPlaces(2)
}

/** Month steps that stay at the end of a short month instead of spilling into the next. */
export function dueDates(first: string, frequency: keyof typeof MONTHS, count: number): Date[] {
  const [y, m, d] = first.split('-').map(Number) as [number, number, number]
  return Array.from({ length: frequency === 'ONCE' ? 1 : count }, (_, i) => {
    const month = m - 1 + i * MONTHS[frequency]
    const last = new Date(Date.UTC(y, month + 1, 0)).getUTCDate()
    return new Date(Date.UTC(y, month, Math.min(d, last)))
  })
}

export const listTypes = (actor: AuthUser) =>
  prisma.chargeType.findMany({ where: { organizationId: actor.organizationId, active: true }, orderBy: { name: 'asc' } })

export async function createType(actor: AuthUser, input: z.infer<typeof typeSchema>) {
  const type = await prisma.chargeType.create({ data: { ...input, organizationId: actor.organizationId } })
  await writeAudit(prisma, actor, 'CREATE', 'charge-type', type.id, undefined, input)
  return type
}

// Retired, not deleted: old charges still point at it. Change a price by retiring and adding.
export async function retireType(actor: AuthUser, id: string) {
  const { count } = await prisma.chargeType.updateMany({ where: { id, organizationId: actor.organizationId }, data: { active: false } })
  if (!count) throw new ChargeError('Charge type not found', 404)
  await writeAudit(prisma, actor, 'UPDATE', 'charge-type', id)
}

async function findDeal(actor: AuthUser, dealId: string) {
  const deal = await prisma.deal.findFirst({
    where: { id: dealId, organizationId: actor.organizationId, ...readScope(actor, actor.role === 'SALES_AGENT' ? { agentId: actor.id } : {}) },
    select: { status: true, netSaleValue: true, unit: { select: { area: true } } },
  })
  if (!deal) throw new ChargeError('Deal not found', 404)
  return deal
}

export async function listCharges(actor: AuthUser, dealId: string) {
  await findDeal(actor, dealId)
  return prisma.unitCharge.findMany({ where: { dealId, organizationId: actor.organizationId, voidedAt: null }, orderBy: [{ dueDate: 'asc' }, { name: 'asc' }] })
}

export async function bill(actor: AuthUser, dealId: string, input: z.infer<typeof billSchema>) {
  const deal = await findDeal(actor, dealId)
  if (deal.status === 'CANCELLED') throw new ChargeError('This deal is cancelled', 409)
  const type = await prisma.chargeType.findFirst({ where: { id: input.typeId, organizationId: actor.organizationId, active: true } })
  if (!type) throw new ChargeError('Charge type not found', 404)
  const amount = input.amount ? new Prisma.Decimal(input.amount) : chargeAmount(type, deal.unit.area, deal.netSaleValue)
  if (!amount.gt(0)) throw new ChargeError('The amount works out to zero', 409)
  const dates = dueDates(input.firstDue, type.frequency as keyof typeof MONTHS, input.count)
  const { count } = await prisma.unitCharge.createMany({
    data: dates.map((dueDate) => ({ organizationId: actor.organizationId, dealId, typeId: type.id, name: type.name, amount, dueDate })),
    skipDuplicates: true,
  })
  await writeAudit(prisma, actor, 'CREATE', 'unit-charge', dealId, undefined, { typeId: type.id, amount: amount.toString(), added: count })
  return { added: count }
}

// Both are conditional updates, so a double click records once and a paid charge cannot be voided.
export async function pay(actor: AuthUser, id: string, input: z.infer<typeof paySchema>) {
  const { count } = await prisma.unitCharge.updateMany({
    where: { id, organizationId: actor.organizationId, paidAt: null, voidedAt: null },
    data: { paidAt: new Date(), paidMethod: input.method, reference: input.reference || null },
  })
  if (!count) throw new ChargeError('This charge is already paid or cancelled', 409)
  await writeAudit(prisma, actor, 'UPDATE', 'unit-charge', id, undefined, { paid: true, ...input })
}

/** Cancels an unpaid charge, or takes back a payment recorded by mistake. The audit log keeps both. */
export async function undo(actor: AuthUser, id: string) {
  const where = { id, organizationId: actor.organizationId, voidedAt: null }
  const charge = await prisma.unitCharge.findFirst({ where })
  if (!charge) throw new ChargeError('Charge not found', 404)
  const { count } = await prisma.unitCharge.updateMany({
    where: { ...where, paidAt: charge.paidAt },
    data: charge.paidAt ? { paidAt: null, paidMethod: null, reference: null } : { voidedAt: new Date() },
  })
  if (!count) throw new ChargeError('This charge just changed. Try again.', 409)
  await writeAudit(prisma, actor, 'UPDATE', 'unit-charge', id,
    { paidAt: charge.paidAt?.toISOString() ?? null, method: charge.paidMethod, reference: charge.reference },
    { undone: charge.paidAt ? 'payment' : 'charge' })
}
