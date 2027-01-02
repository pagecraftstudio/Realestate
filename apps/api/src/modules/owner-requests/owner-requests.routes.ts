import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import * as svc from './owner-requests.service.js'

const id = (req: FastifyRequest) => (req.params as { id: string }).id
const Filter = z.object({ dealId: z.string().max(40).optional(), status: z.enum(svc.STATUSES).optional() })

export async function ownerRequestsRoutes(fastify: FastifyInstance) {
  const read = { preHandler: [authenticate, requirePermission('deals', 'read')] }
  const edit = { preHandler: [authenticate, requirePermission('deals', 'update')] }

  fastify.get('/', read, async (req) => svc.listRequests(req.authUser!, Filter.parse(req.query)))
  fastify.post('/deals/:id', edit, async (req, reply) =>
    reply.status(201).send(await svc.createRequest(req.authUser!, id(req), svc.createSchema.parse(req.body))))
  fastify.patch('/:id', edit, async (req, reply) => {
    await svc.updateRequest(req.authUser!, id(req), svc.updateSchema.parse(req.body))
    return reply.status(204).send()
  })
}
