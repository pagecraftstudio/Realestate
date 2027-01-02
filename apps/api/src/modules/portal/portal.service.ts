import { createHash, randomBytes } from 'node:crypto'
import { Prisma, UserRole } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { getPresignedDownloadUrl } from '../../lib/storage.js'
import { addRequest } from '../owner-requests/owner-requests.service.js'
import type { AuthUser } from '../../types/auth.js'

export class PortalError extends Error {
  constructor(msg: string, readonly statusCode: number) { super(msg); this.name = 'PortalError' }
}

export const LINK_DAYS = 30
const MAX_TRIES = 5
const hash = (token: string) => createHash('sha256').update(token).digest('hex')

/** Last six letters or numbers of an ID, whichever digits the keyboard typed. */
export const idTail = (value: string | null | undefined) =>
  (value ?? '')
    .replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf))
    .replace(/[^0-9a-z]/gi, '')
    .toUpperCase()
    .slice(-6)

/** Agents send links to their own clients only, whatever they are allowed to see. */
async function ownCustomer(actor: AuthUser, customerId: string) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, organizationId: actor.organizationId, ...(actor.role === UserRole.SALES_AGENT ? { assignedAgentId: actor.id } : {}) },
    select: { id: true, idNumber: true },
  })
  if (!customer) throw new PortalError('Customer not found', 404)
  return customer
}

const live = (organizationId: string, customerId: string) => ({
  organizationId, customerId, revokedAt: null, expiresAt: { gt: new Date() }, failedAttempts: { lt: MAX_TRIES },
})

export async function linkStatus(actor: AuthUser, customerId: string) {
  await ownCustomer(actor, customerId)
  const link = await prisma.portalLink.findFirst({ where: live(actor.organizationId, customerId), select: { expiresAt: true } })
  return { expiresAt: link?.expiresAt ?? null }
}

/** One live link per client. The token is returned once and never stored. */
export async function createLink(actor: AuthUser, customerId: string) {
  const customer = await ownCustomer(actor, customerId)
  if (idTail(customer.idNumber).length < 6) throw new PortalError('Save the client\'s national ID or passport number first', 409)
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + LINK_DAYS * 86_400_000)
  await prisma.$transaction(async (tx) => {
    await tx.portalLink.updateMany({ where: { organizationId: actor.organizationId, customerId, revokedAt: null }, data: { revokedAt: new Date() } })
    await tx.portalLink.create({ data: { organizationId: actor.organizationId, customerId, tokenHash: hash(token), expiresAt, createdById: actor.userId } })
    await writeAudit(tx, actor, 'UPDATE', 'customer-portal-link', customerId)
  })
  return { token, expiresAt }
}

export async function revokeLink(actor: AuthUser, customerId: string) {
  await ownCustomer(actor, customerId)
  await prisma.portalLink.updateMany({ where: { organizationId: actor.organizationId, customerId, revokedAt: null }, data: { revokedAt: new Date() } })
  await writeAudit(prisma, actor, 'UPDATE', 'customer-portal-link', customerId)
  return { expiresAt: null }
}

// ─── Buyer side: no sign-in, so every call proves the link and the ID again ───

async function open(token: string, digits: string) {
  const link = await prisma.portalLink.findUnique({
    where: { tokenHash: hash(token) },
    include: { customer: { select: { fullName: true, idNumber: true } }, organization: { select: { name: true, phone: true, currency: true } } },
  })
  // Count the try before checking it, so parallel guesses cannot slip past the limit.
  const counted = link && await prisma.portalLink.updateMany({
    where: { id: link.id, ...live(link.organizationId, link.customerId) },
    data: { failedAttempts: { increment: 1 } },
  })
  if (!link || !counted?.count) throw new PortalError('This link is no longer valid', 404)
  if (idTail(digits) !== idTail(link.customer.idNumber)) throw new PortalError('Those digits do not match', 403)
  await prisma.portalLink.update({ where: { id: link.id }, data: { failedAttempts: 0 } })
  return link
}

const sum = (rows: { amount: Prisma.Decimal }[]) => rows.reduce((total, r) => total.plus(r.amount), new Prisma.Decimal(0))

export async function statement(token: string, digits: string) {
  const link = await open(token, digits)
  const mine = { organizationId: link.organizationId, customerId: link.customerId }
  const deals = await prisma.deal.findMany({
    where: mine,
    orderBy: { createdAt: 'desc' },
    // Named fields only: nothing about commissions, discounts, agents or notes leaves the company.
    select: {
      id: true, dealNumber: true, status: true, netSaleValue: true,
      transfers: { where: { status: 'APPROVED' }, orderBy: { decidedAt: 'desc' }, take: 1, select: { decidedAt: true } },
      handover: { select: { handedOverAt: true } },
      ownerRequests: { orderBy: { createdAt: 'desc' }, select: { kind: true, asking: true, status: true, reply: true, createdAt: true } },
      unitCharges: { where: { voidedAt: null }, orderBy: { dueDate: 'asc' }, select: { name: true, amount: true, dueDate: true, paidAt: true } },
      // The vendor and cost stay inside the company; the buyer sees status, visit date and reply.
      maintenanceRequests: { orderBy: { createdAt: 'desc' }, select: { description: true, status: true, reply: true, visitOn: true, createdAt: true } },
      unit: { select: { unitNumber: true, project: { select: { name: true } } } },
      paymentPlan: { select: { downPayment: true, installments: { where: { status: { not: 'CANCELLED' } }, orderBy: { dueDate: 'asc' }, select: { dueDate: true, amount: true, remainingAmount: true, status: true } } } },
      payments: { where: { status: 'COMPLETED' }, orderBy: { paidAt: 'asc' }, select: { id: true, amount: true, method: true, referenceNumber: true, paidAt: true } },
      refunds: { where: { voidedAt: null }, orderBy: { paidAt: 'asc' }, select: { amount: true, paidAt: true } },
    },
  })
  const files = await prisma.document.findMany({
    where: { organizationId: link.organizationId, relatedType: 'DEAL', relatedId: { in: deals.map((d) => d.id) } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, relatedId: true, createdAt: true },
  })

  return {
    customer: link.customer.fullName,
    company: link.organization,
    deals: deals.map(({ id, transfers, ownerRequests, handover, maintenanceRequests, unitCharges, unit, paymentPlan, payments, refunds, netSaleValue, ...deal }) => {
      const cancelled = deal.status === 'CANCELLED'
      const since = transfers[0]?.decidedAt ?? new Date(0)
      const installments = paymentPlan?.installments ?? []
      const next = installments.find((i) => i.remainingAmount.gt(0))
      return {
        ...deal,
        canRequest: !cancelled && !!handover?.handedOverAt,
        requests: maintenanceRequests.filter((r) => r.createdAt >= since),
        canAsk: !cancelled,
        ownerRequests: ownerRequests.filter((r) => r.createdAt >= since),
        charges: unitCharges,
        unit: `${unit.unitNumber} · ${unit.project.name}`,
        price: netSaleValue,
        downPayment: paymentPlan?.downPayment ?? null,
        paid: sum(payments),
        refunded: sum(refunds),
        remaining: cancelled ? new Prisma.Decimal(0) : netSaleValue.minus(sum(payments)),
        nextDue: next ? { dueDate: next.dueDate, amount: next.remainingAmount } : null,
        installments,
        payments: payments.map(({ id: paymentId, ...p }) => ({ ...p, receipt: paymentId.slice(-8).toUpperCase() })),
        documents: files.filter((f) => f.relatedId === id && f.createdAt >= since).map(({ id: fileId, name }) => ({ id: fileId, name })),
      }
    }),
  }
}

const MAX_OPEN_REQUESTS = 10

/** A buyer asks for a repair on a unit whose keys they already have. */
export async function requestMaintenance(token: string, digits: string, dealNumber: string, description: string) {
  const link = await open(token, digits)
  const deal = await prisma.deal.findFirst({
    where: {
      organizationId: link.organizationId, customerId: link.customerId, dealNumber,
      status: { not: 'CANCELLED' }, handover: { is: { handedOverAt: { not: null } } },
    },
    select: { id: true },
  })
  if (!deal) throw new PortalError('Unit not found', 404)
  const waiting = await prisma.maintenanceRequest.count({ where: { dealId: deal.id, status: { in: ['OPEN', 'IN_PROGRESS'] } } })
  if (waiting >= MAX_OPEN_REQUESTS) throw new PortalError('Too many open requests', 409)
  await prisma.maintenanceRequest.create({ data: { organizationId: link.organizationId, dealId: deal.id, description } })
  return { sent: true }
}

/** A buyer asks the company to resell their unit, or to rent it out once they have the keys. */
export async function requestOwner(token: string, digits: string, dealNumber: string, input: Parameters<typeof addRequest>[2]) {
  const link = await open(token, digits)
  const deal = await prisma.deal.findFirst({
    where: {
      organizationId: link.organizationId, customerId: link.customerId, dealNumber, status: { not: 'CANCELLED' },
      ...(input.kind === 'RENT' && { handover: { is: { handedOverAt: { not: null } } } }),
    },
    select: { id: true },
  })
  if (!deal) throw new PortalError('Unit not found', 404)
  await addRequest(link.organizationId, deal.id, input)
  return { sent: true }
}

export async function documentUrl(token: string, digits: string, documentId: string) {
  const link = await open(token, digits)
  const file = await prisma.document.findFirst({ where: { id: documentId, organizationId: link.organizationId, relatedType: 'DEAL' } })
  const theirs = file && await prisma.deal.count({
    where: {
      id: file.relatedId, organizationId: link.organizationId, customerId: link.customerId,
      // Files from before a transfer belong to the previous buyer.
      transfers: { none: { status: 'APPROVED', decidedAt: { gt: file.createdAt } } },
    },
  })
  if (!file || !theirs) throw new PortalError('Document not found', 404)
  return { url: await getPresignedDownloadUrl(file.fileUrl, 60) }
}
