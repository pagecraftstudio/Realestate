import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import { prisma } from '../../lib/prisma.js'
import { lockOrgSettings } from '../../lib/org-settings.js'
import { writeAudit } from '../../lib/audit.js'
import { followUpRulesSchema } from '../../lib/follow-up-rules.js'
import { LEAD_ASSIGNMENT } from '../../lib/sales-rules.js'

const OrgSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  settings: z.object({
    currency: z.string().regex(/^[A-Z]{3}$/),
    timezone: z.string().max(64),
    notificationEmail: z.boolean(),
    notificationWhatsApp: z.boolean(),
    reservations: z.object({
      holdDays: z.number().int().min(1).max(365).nullable(),
      minDeposit: z.number().positive().nullable(),
      agentNeedsApproval: z.boolean(),
      formTerms: z.string().max(8000).optional(),
    }),
    collections: z.object({
      graceDays: z.number().int().min(0).max(90),
      lateFeeType: z.enum(['NONE', 'FIXED', 'PERCENT_PER_MONTH']),
      lateFeeValue: z.number().min(0),
      redepositBounced: z.boolean(),
      rescheduleApproverRoles: z.array(z.string()).max(10).default([]),
    }),
    followUpRules: followUpRulesSchema,
    commissions: z.object({
      agentRate: z.number().min(0).max(100),
      managerRate: z.number().min(0).max(100),
      approverRoles: z.array(z.string()).max(10),
      payerRoles: z.array(z.string()).max(10),
    }),
    sales: z.object({
      agentSeesAll: z.boolean(),
      maxAgentDiscountPct: z.number().min(0).max(100).nullable(),
      leadAssignment: z.enum(LEAD_ASSIGNMENT),
    }),
  }).partial().optional(),
})
const RuleSchema = z.object({ signal: z.string().trim().min(1).max(120), points: z.number().int().min(-100).max(100) })

const orgSelect = { id: true, name: true, slug: true, plan: true, status: true, currency: true, timezone: true, settings: true } as const
const ruleSelect = { id: true, signal: true, points: true } as const

export async function settingsRoutes(fastify: FastifyInstance): Promise<void> {
  const preHandler = [authenticate, requirePermission('settings', 'manage')]

  const getOrg = async (id: string) => {
    const { currency, timezone, settings, ...org } = await prisma.organization.findUniqueOrThrow({ where: { id }, select: orgSelect })
    return { ...org, settings: { ...(settings as object), currency, timezone } }
  }

  fastify.get('/org', { preHandler }, async (request) => getOrg(request.authUser!.organizationId))

  fastify.patch('/org', { preHandler }, async (request) => {
    const actor = request.authUser!
    const { name, settings } = OrgSchema.parse(request.body)
    const { currency, timezone, ...rest } = settings ?? {}
    await prisma.$transaction(async (tx) => {
      const current = await lockOrgSettings(tx, actor.organizationId)
      await tx.organization.update({
        where: { id: actor.organizationId },
        data: { name, currency, timezone, settings: { ...current, ...rest } },
      })
    })
    await writeAudit(prisma, actor, 'UPDATE', 'organization', actor.organizationId)
    return getOrg(actor.organizationId)
  })

  fastify.get('/lead-scoring-rules', { preHandler }, async (request) =>
    prisma.leadScoringRule.findMany({
      where: { organizationId: request.authUser!.organizationId },
      select: ruleSelect,
      orderBy: { createdAt: 'asc' },
    }),
  )

  fastify.post('/lead-scoring-rules', { preHandler }, async (request, reply) => {
    const data = RuleSchema.parse(request.body)
    return reply.status(201).send(
      await prisma.leadScoringRule.create({ data: { ...data, organizationId: request.authUser!.organizationId }, select: ruleSelect }),
    )
  })

  fastify.patch<{ Params: { id: string } }>('/lead-scoring-rules/:id', { preHandler }, async (request, reply) => {
    const data = RuleSchema.partial().parse(request.body)
    const where = { id: request.params.id, organizationId: request.authUser!.organizationId }
    const { count } = await prisma.leadScoringRule.updateMany({ where, data })
    if (!count) return reply.status(404).send({ message: 'Rule not found' })
    return prisma.leadScoringRule.findFirst({ where, select: ruleSelect })
  })
}
