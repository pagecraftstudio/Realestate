import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { readScope } from '../../lib/sales-rules.js'
import type { AuthUser } from '../../types/auth.js'

export const KINDS = ['RESALE', 'RENT'] as const
export const STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const
const OPEN = ['OPEN', 'IN_PROGRESS']

export const createSchema = z.object({
  kind: z.enum(KINDS),
  asking: z.string().trim().regex(/^\d{1,12}(\.\d{1,2})?$/).optional(),
  note: z.string().trim().max(1000).default(''),
})
export const updateSchema = z.object({ status: z.enum(STATUSES), reply: z.string().trim().max(1000).default('') })

export class OwnerRequestError extends Error {
  constructor(message: string, readonly statusCode: number) { super(message); this.name = 'OwnerRequestError' }
}

const scoped = (actor: AuthUser) => ({
  organizationId: actor.organizationId, ...readScope(actor, actor.role === 'SALES_AGENT' ? { agentId: actor.id } : {}),
})

/** The database allows one open request of each kind per deal. */
const oneOpen = (error: unknown): never => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new OwnerRequestError('There is already an open request for this unit', 409)
  throw error
}

export function addRequest(organizationId: string, dealId: string, input: z.infer<typeof createSchema>) {
  return prisma.ownerRequest
    .create({ data: { organizationId, dealId, kind: input.kind, asking: input.asking ?? null, note: input.note || null }, select: { id: true } })
    .catch(oneOpen)
}

export async function createRequest(actor: AuthUser, dealId: string, input: z.infer<typeof createSchema>) {
  const deal = await prisma.deal.findFirst({ where: { id: dealId, ...scoped(actor) }, select: { status: true } })
  if (!deal) throw new OwnerRequestError('Deal not found', 404)
  if (deal.status === 'CANCELLED') throw new OwnerRequestError('This deal is cancelled', 409)
  const row = await addRequest(actor.organizationId, dealId, input)
  await writeAudit(prisma, actor, 'CREATE', 'owner-request', row.id, undefined, input)
  return row
}

/** One deal's whole history, or every request in one status. */
export function listRequests(actor: AuthUser, filter: { dealId?: string; status?: (typeof STATUSES)[number] }) {
  return prisma.ownerRequest.findMany({
    where: {
      organizationId: actor.organizationId, deal: scoped(actor),
      ...(filter.dealId ? { dealId: filter.dealId } : { status: filter.status ?? { in: OPEN } }),
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { deal: { select: { customer: { select: { fullName: true, phone: true } }, unit: { select: { unitNumber: true, project: { select: { name: true } } } } } } },
  })
}

export async function updateRequest(actor: AuthUser, id: string, input: z.infer<typeof updateSchema>) {
  const found = await prisma.ownerRequest.findFirst({ where: { id, organizationId: actor.organizationId, deal: scoped(actor) }, select: { id: true } })
  if (!found) throw new OwnerRequestError('Request not found', 404)
  await prisma.ownerRequest.update({ where: { id }, data: { status: input.status, reply: input.reply || null } }).catch(oneOpen)
  await writeAudit(prisma, actor, 'UPDATE', 'owner-request', id, undefined, input)
}

/** Called when the sale, the transfer or the lease that answers a request happens. */
export function closeRequests(tx: Prisma.TransactionClient, dealId: string, status: 'DONE' | 'CANCELLED', kind?: (typeof KINDS)[number]) {
  return tx.ownerRequest.updateMany({ where: { dealId, kind, status: { in: OPEN } }, data: { status } })
}
