import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'

export const STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const
const updateSchema = z.object({
  status: z.enum(STATUSES),
  vendor: z.string().trim().max(200),
  reply: z.string().trim().max(1000),
})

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
        id: true, description: true, status: true, vendor: true, reply: true, createdAt: true,
        deal: { select: { customer: { select: { fullName: true, phone: true } }, unit: { select: { unitNumber: true, project: { select: { name: true } } } } } },
      },
    })
  })

  fastify.patch('/:id', staff, async (req, reply) => {
    const { id } = req.params as { id: string }
    const input = updateSchema.parse(req.body)
    const actor = req.authUser!
    const { count } = await prisma.maintenanceRequest.updateMany({ where: { id, organizationId: actor.organizationId }, data: input })
    if (!count) return reply.status(404).send({ error: 'Request not found' })
    await writeAudit(prisma, actor, 'UPDATE', 'maintenance', id, undefined, input)
    return reply.status(204).send()
  })
}
