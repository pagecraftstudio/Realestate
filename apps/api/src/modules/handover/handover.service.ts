import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { readScope } from '../../lib/sales-rules.js'
import type { AuthUser } from '../../types/auth.js'

export const CHECKLIST = ['electricity', 'water', 'plumbing', 'doorsWindows', 'finishing', 'meters'] as const

export const checklistSchema = z.object({ checked: z.array(z.enum(CHECKLIST)).max(CHECKLIST.length) })
export const defectSchema = z.object({ description: z.string().trim().min(3).max(500), documentId: z.string().max(40).optional() })
export const fixSchema = z.object({ fixed: z.boolean() })
export const completeSchema = z.object({
  receivedBy: z.string().trim().min(2).max(200),
  keysCount: z.coerce.number().int().min(1).max(50),
  acceptOpenDefects: z.boolean().default(false),
})

class HandoverError extends Error {
  constructor(message: string, readonly statusCode: number) { super(message); this.name = 'HandoverError' }
}

async function findDeal(actor: AuthUser, dealId: string) {
  const deal = await prisma.deal.findFirst({
    where: { id: dealId, organizationId: actor.organizationId, ...readScope(actor, actor.role === 'SALES_AGENT' ? { agentId: actor.id } : {}) },
    select: { id: true, status: true },
  })
  if (!deal) throw new HandoverError('Deal not found', 404)
  return deal
}

async function openDeal(actor: AuthUser, dealId: string) {
  const deal = await findDeal(actor, dealId)
  if (deal.status === 'CANCELLED') throw new HandoverError('This deal is cancelled', 409)
}

export async function getHandover(actor: AuthUser, dealId: string) {
  await findDeal(actor, dealId)
  const where = { dealId, organizationId: actor.organizationId }
  const [handover, defects] = await Promise.all([
    prisma.handover.findFirst({ where }),
    prisma.handoverDefect.findMany({ where, orderBy: { createdAt: 'asc' } }),
  ])
  return {
    items: CHECKLIST,
    checked: handover?.checked ?? [],
    handedOverAt: handover?.handedOverAt ?? null,
    receivedBy: handover?.receivedBy ?? null,
    keysCount: handover?.keysCount ?? null,
    defects,
  }
}

const ensureRow = (actor: AuthUser, dealId: string) =>
  prisma.handover.upsert({ where: { dealId }, create: { dealId, organizationId: actor.organizationId }, update: {} })

export async function saveChecklist(actor: AuthUser, dealId: string, input: z.infer<typeof checklistSchema>) {
  await openDeal(actor, dealId)
  await ensureRow(actor, dealId)
  const { count } = await prisma.handover.updateMany({
    where: { dealId, organizationId: actor.organizationId, handedOverAt: null },
    data: { checked: [...new Set(input.checked)] },
  })
  if (!count) throw new HandoverError('The keys were already handed over', 409)
}

// Defects stay editable after delivery: buyers find problems once they move in.
export async function addDefect(actor: AuthUser, dealId: string, input: z.infer<typeof defectSchema>) {
  await openDeal(actor, dealId)
  if (input.documentId) {
    const photo = await prisma.document.findFirst({
      where: { id: input.documentId, organizationId: actor.organizationId, relatedType: 'DEAL', relatedId: dealId },
      select: { id: true },
    })
    if (!photo) throw new HandoverError('Photo not found on this deal', 404)
  }
  return prisma.handoverDefect.create({ data: { ...input, dealId, organizationId: actor.organizationId } })
}

export async function setDefectFixed(actor: AuthUser, dealId: string, defectId: string, fixed: boolean) {
  await findDeal(actor, dealId)
  const { count } = await prisma.handoverDefect.updateMany({
    where: { id: defectId, dealId, organizationId: actor.organizationId },
    data: { fixedAt: fixed ? new Date() : null },
  })
  if (!count) throw new HandoverError('Defect not found', 404)
}

export async function completeHandover(actor: AuthUser, dealId: string, input: z.infer<typeof completeSchema>) {
  await openDeal(actor, dealId)
  await ensureRow(actor, dealId)
  await prisma.$transaction(async (tx) => {
    const where = { dealId, organizationId: actor.organizationId }
    const row = await tx.handover.findFirstOrThrow({ where })
    if (CHECKLIST.some((item) => !row.checked.includes(item))) throw new HandoverError('Finish the checklist first', 409)
    const open = await tx.handoverDefect.count({ where: { ...where, fixedAt: null } })
    if (open && !input.acceptOpenDefects) throw new HandoverError('There are open defects', 409)
    const { count } = await tx.handover.updateMany({
      where: { ...where, handedOverAt: null },
      data: { handedOverAt: new Date(), receivedBy: input.receivedBy, keysCount: input.keysCount },
    })
    if (!count) throw new HandoverError('The keys were already handed over', 409)
    await writeAudit(tx, actor, 'UPDATE', 'handover', dealId, undefined, {
      receivedBy: input.receivedBy, keysCount: input.keysCount, openDefects: open,
    })
  })
}
