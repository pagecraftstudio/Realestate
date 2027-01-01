/**
 * Who to message today, from the fixed rules and the company's own. Read-only: a person sends each message.
 * A day is a UTC day, the same rule the overdue job uses.
 */
import { prisma } from '../../lib/prisma.js'
import { can } from '../../lib/rbac.js'
import { collectionRules } from '../../lib/collection-rules.js'
import { followUpRules } from '../../lib/follow-up-rules.js'
import { noticeBy } from '../leases/leases.service.js'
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
  const inDays = (n: number) => new Date(today + n * DAY)

  const [sent, org] = await Promise.all([
    prisma.communication.findMany({
      where: { organizationId, direction: 'OUTBOUND', sentAt: { gte: new Date(today) } },
      select: { leadId: true, customerId: true },
    }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { settings: true } }),
  ])
  const messaged = new Set(sent.flatMap((c) => [c.leadId, c.customerId]))

  /** One row per client, totalling their unpaid installments due in the range. */
  async function owed(dueDate: { gte?: Date; lt: Date }, minAmount: number | null = null) {
    if (!can(actor, 'installments', 'manage')) return []
    const installments = await prisma.installment.findMany({
      where: {
        organizationId, status: { notIn: ['PAID', 'CANCELLED'] }, remainingAmount: { gt: 0 }, dueDate,
        paymentPlan: { deal: { status: { not: 'CANCELLED' }, ...(own && { agentId: actor.id }) } },
      },
      select: { dueDate: true, remainingAmount: true, paymentPlan: { select: { deal: { select: { customer: { select: person } } } } } },
      orderBy: { dueDate: 'asc' },
      take: 1000, // shortcut: beyond this the newest dues are cut; page when a company gets there.
    })
    const byClient = new Map<string, { customerId: string; name: string; phone: string | null; amount: number; count: number; dueDate: Date; sentToday: boolean }>()
    for (const row of installments) {
      const c = row.paymentPlan.deal.customer
      const item = byClient.get(c.id) ?? { customerId: c.id, name: c.fullName, phone: c.whatsapp || c.phone, amount: 0, count: 0, dueDate: row.dueDate, sentToday: messaged.has(c.id) }
      item.amount = Math.round((item.amount + Number(row.remainingAmount)) * 100) / 100
      item.count += 1
      byClient.set(c.id, item)
    }
    return [...byClient.values()].filter((x) => x.amount >= (minAmount ?? 0))
  }

  async function viewingsBefore(end: Date) {
    if (!can(actor, 'viewings', 'read')) return []
    const viewings = await prisma.viewing.findMany({
      where: {
        organizationId, status: { in: ['SCHEDULED', 'CONFIRMED', 'RESCHEDULED'] },
        scheduledAt: { gte: new Date(today), lt: end }, ...(own && { agentId: actor.id }),
      },
      select: { id: true, scheduledAt: true, lead: { select: person }, customer: { select: person } },
      orderBy: { scheduledAt: 'asc' },
      take: 100,
    })
    return viewings.flatMap((v) => {
      const who = v.customer ?? v.lead
      return who ? [{
        ...(v.customer ? { customerId: who.id } : { leadId: who.id }),
        key: v.id, name: who.fullName, phone: who.whatsapp || who.phone, at: v.scheduledAt, sentToday: messaged.has(who.id),
      }] : []
    })
  }

  async function quietLeads(days: number) {
    if (!can(actor, 'leads', 'read')) return []
    const before = new Date(now.getTime() - days * DAY)
    const leads = await prisma.lead.findMany({
      where: {
        organizationId, status: { notIn: ['WON', 'LOST', 'UNQUALIFIED', 'RESERVED'] }, ...(own && { assignedAgentId: actor.id }),
        OR: [{ lastContactedAt: { lt: before } }, { lastContactedAt: null, createdAt: { lt: before } }],
      },
      select: { ...person, lastContactedAt: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
      take: 100,
    })
    return leads.map((l) => ({
      leadId: l.id, name: l.fullName, phone: l.whatsapp || l.phone, since: l.lastContactedAt ?? l.createdAt, sentToday: messaged.has(l.id),
    }))
  }

  const rentScope = { organizationId, deal: { status: { not: 'CANCELLED' as const }, ...(own && { agentId: actor.id }) } }

  /** One row per tenant: rent that is late or due within a week. */
  async function rentOwed() {
    if (!can(actor, 'deals', 'read')) return []
    const dues = await prisma.rentDue.findMany({
      where: { organizationId, paidAt: null, voidedAt: null, dueDate: { lt: inDays(8) }, lease: rentScope },
      select: { dueDate: true, amount: true, lease: { select: { tenant: { select: person } } } },
      orderBy: { dueDate: 'asc' },
      take: 1000,
    })
    const byTenant = new Map<string, { customerId: string; name: string; phone: string | null; amount: number; count: number; dueDate: Date; sentToday: boolean }>()
    for (const row of dues) {
      const c = row.lease.tenant
      const item = byTenant.get(c.id) ?? { customerId: c.id, name: c.fullName, phone: c.whatsapp || c.phone, amount: 0, count: 0, dueDate: row.dueDate, sentToday: messaged.has(c.id) }
      item.amount = Math.round((item.amount + Number(row.amount)) * 100) / 100
      item.count += 1
      byTenant.set(c.id, item)
    }
    return [...byTenant.values()]
  }

  /** Running leases whose notice date has arrived. */
  async function renewalsDue() {
    if (!can(actor, 'deals', 'read')) return []
    const leases = await prisma.lease.findMany({
      where: { ...rentScope, endedAt: null, endDate: { gte: new Date(today), lte: inDays(365) } }, // notice is 365 days at most
      select: { id: true, endDate: true, noticeDays: true, tenant: { select: person } },
      orderBy: { endDate: 'asc' },
    })
    return leases.filter((l) => noticeBy(l).getTime() <= today).map((l) => ({
      key: l.id, customerId: l.tenant.id, name: l.tenant.fullName, phone: l.tenant.whatsapp || l.tenant.phone, endDate: l.endDate, sentToday: messaged.has(l.tenant.id),
    }))
  }

  const [rent, renewals, late, due, viewings, leads, custom] = await Promise.all([
    rentOwed(),
    renewalsDue(),
    owed({ lt: lateBefore }),
    owed({ gte: lateBefore, lt: monthEnd }),
    viewingsBefore(inDays(2)),
    quietLeads(QUIET_DAYS),
    Promise.all(followUpRules(org.settings).map(async ({ id, name, kind, days, minAmount, message }) => ({
      id, name, kind, message,
      rows: kind === 'late' ? await owed({ lt: new Date(Math.min(inDays(1 - days).getTime(), lateBefore.getTime())) }, minAmount)
        : kind === 'due' ? await owed({ gte: new Date(today), lt: inDays(days + 1) }, minAmount)
        : kind === 'viewings' ? await viewingsBefore(inDays(days + 1))
        : await quietLeads(days),
    }))),
  ])
  return { late, due, viewings, leads, rent, renewals, custom }
}
