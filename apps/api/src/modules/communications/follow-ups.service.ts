/**
 * Who to message today, from fixed rules. Read-only: a person sends each message.
 * A day is a UTC day, the same rule the overdue job uses.
 */
import { prisma } from '../../lib/prisma.js'
import { can } from '../../lib/rbac.js'
import { collectionRules } from '../../lib/collection-rules.js'
import type { AuthUser } from '../../types/auth.js'

const DAY = 86_400_000
const QUIET_DAYS = 7
const person = { id: true, fullName: true, phone: true, whatsapp: true } as const

export async function followUps(actor: AuthUser) {
  const organizationId = actor.organizationId
  const own = actor.role === 'SALES_AGENT'
  const now = new Date()
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const lateBefore = new Date(today - (actor.collections ?? collectionRules(null)).graceDays * DAY)
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))

  const [installments, viewings, leads, sent] = await Promise.all([
    can(actor, 'installments', 'manage')
      ? prisma.installment.findMany({
          where: {
            organizationId, status: { notIn: ['PAID', 'CANCELLED'] }, remainingAmount: { gt: 0 }, dueDate: { lt: monthEnd },
            paymentPlan: { deal: { status: { not: 'CANCELLED' }, ...(own && { agentId: actor.id }) } },
          },
          select: { dueDate: true, remainingAmount: true, paymentPlan: { select: { deal: { select: { customer: { select: person } } } } } },
          orderBy: { dueDate: 'asc' },
          take: 1000, // shortcut: beyond this the newest dues are cut; page when a company gets there.
        })
      : [],
    can(actor, 'viewings', 'read')
      ? prisma.viewing.findMany({
          where: {
            organizationId, status: { in: ['SCHEDULED', 'CONFIRMED', 'RESCHEDULED'] },
            scheduledAt: { gte: new Date(today), lt: new Date(today + 2 * DAY) }, ...(own && { agentId: actor.id }),
          },
          select: { id: true, scheduledAt: true, lead: { select: person }, customer: { select: person } },
          orderBy: { scheduledAt: 'asc' },
          take: 100,
        })
      : [],
    can(actor, 'leads', 'read')
      ? prisma.lead.findMany({
          where: {
            organizationId, status: { notIn: ['WON', 'LOST', 'UNQUALIFIED', 'RESERVED'] }, ...(own && { assignedAgentId: actor.id }),
            OR: [
              { lastContactedAt: { lt: new Date(now.getTime() - QUIET_DAYS * DAY) } },
              { lastContactedAt: null, createdAt: { lt: new Date(now.getTime() - QUIET_DAYS * DAY) } },
            ],
          },
          select: { ...person, lastContactedAt: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
          take: 100,
        })
      : [],
    prisma.communication.findMany({
      where: { organizationId, direction: 'OUTBOUND', sentAt: { gte: new Date(today) } },
      select: { leadId: true, customerId: true },
    }),
  ])

  const messaged = new Set(sent.flatMap((c) => [c.leadId, c.customerId]))
  const owed = (rows: typeof installments) => {
    const byClient = new Map<string, { customerId: string; name: string; phone: string | null; amount: number; count: number; dueDate: Date; sentToday: boolean }>()
    for (const row of rows) {
      const c = row.paymentPlan.deal.customer
      const item = byClient.get(c.id) ?? { customerId: c.id, name: c.fullName, phone: c.whatsapp || c.phone, amount: 0, count: 0, dueDate: row.dueDate, sentToday: messaged.has(c.id) }
      item.amount = Math.round((item.amount + Number(row.remainingAmount)) * 100) / 100
      item.count += 1
      byClient.set(c.id, item)
    }
    return [...byClient.values()]
  }

  return {
    late: owed(installments.filter((i) => i.dueDate < lateBefore)),
    due: owed(installments.filter((i) => i.dueDate >= lateBefore)),
    viewings: viewings.flatMap((v) => {
      const who = v.customer ?? v.lead
      return who ? [{
        ...(v.customer ? { customerId: who.id } : { leadId: who.id }),
        key: v.id, name: who.fullName, phone: who.whatsapp || who.phone, at: v.scheduledAt, sentToday: messaged.has(who.id),
      }] : []
    }),
    leads: leads.map((l) => ({
      leadId: l.id, name: l.fullName, phone: l.whatsapp || l.phone, since: l.lastContactedAt ?? l.createdAt, sentToday: messaged.has(l.id),
    })),
  }
}
