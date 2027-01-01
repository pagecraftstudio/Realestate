import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import { prisma } from '../../lib/prisma.js'
import { lockOrgSettings } from '../../lib/org-settings.js'
import { writeAudit } from '../../lib/audit.js'

export const STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const
export const updateSchema = z.object({
  status: z.enum(STATUSES),
  vendor: z.string().trim().max(200),
  reply: z.string().trim().max(1000),
  visitOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d)).nullable().optional(),
  cost: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/).nullable().optional(),
})

// The company's vendor list lives in its settings; a request keeps the chosen name.
export const vendorsSchema = z.array(z.object({
  name: z.string().trim().min(2).max(200),
  phone: z.string().trim().max(30),
  trade: z.string().trim().max(60),
})).max(100)
const vendorsOf = (settings: unknown) =>
  vendorsSchema.safeParse((settings as { maintenanceVendors?: unknown } | null)?.maintenanceVendors).data ?? []

export async function maintenanceRoutes(fastify: FastifyInstance) {
  // Whoever may edit units looks after them: company admins and property managers.
  const staff = { preHandler: [authenticate, requirePermission('units', 'update')] }

  fastify.get('/', staff, async (req) => {
    const { status } = z.object({ status: z.enum(STATUSES).default('OPEN') }).parse(req.query)
    return prisma.maintenanceRequest.findMany({
      where: { organizationId: req.authUser!.organizationId, status },
      orderBy: { createdAt: status === 'OPEN' || status === 'IN_PROGRESS' ? 'asc' : 'desc' },
      take: 200,
      select: {
        id: true, description: true, status: true, vendor: true, visitOn: true, cost: true, reply: true, createdAt: true,
        deal: { select: { customer: { select: { fullName: true, phone: true } }, unit: { select: { unitNumber: true, project: { select: { name: true } } } } } },
      },
    })
  })

  fastify.get('/vendors', staff, async (req) => {
    const { settings } = await prisma.organization.findUniqueOrThrow({ where: { id: req.authUser!.organizationId }, select: { settings: true } })
    return vendorsOf(settings)
  })

  fastify.put('/vendors', staff, async (req) => {
    const actor = req.authUser!
    const vendors = vendorsSchema.parse(req.body)
    await prisma.$transaction(async (tx) => {
      const current = await lockOrgSettings(tx, actor.organizationId)
      await tx.organization.update({ where: { id: actor.organizationId }, data: { settings: { ...current, maintenanceVendors: vendors } } })
    })
    await writeAudit(prisma, actor, 'UPDATE', 'maintenance-vendors', actor.organizationId)
    return vendors
  })

  fastify.patch('/:id', staff, async (req, reply) => {
    const { id } = req.params as { id: string }
    const input = updateSchema.parse(req.body)
    const actor = req.authUser!
    const { count } = await prisma.maintenanceRequest.updateMany({ where: { id, organizationId: actor.organizationId },
      data: { ...input, visitOn: input.visitOn && new Date(input.visitOn) },
    })
    if (!count) return reply.status(404).send({ error: 'Request not found' })
    await writeAudit(prisma, actor, 'UPDATE', 'maintenance', id, undefined, input)
    return reply.status(204).send()
  })
}
