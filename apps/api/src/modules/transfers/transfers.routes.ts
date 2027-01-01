import type { FastifyInstance, FastifyRequest } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import * as svc from './transfers.service.js'

const id = (req: FastifyRequest) => (req.params as { id: string }).id

export async function transfersRoutes(fastify: FastifyInstance) {
  const read = { preHandler: [authenticate, requirePermission('deals', 'read')] }
  const ask = { preHandler: [authenticate, requirePermission('deals', 'update')] }
  // Approving changes who owns the unit: company admins only.
  const admin = { preHandler: [authenticate, requirePermission('settings', 'update')] }

  fastify.get('/rules', read, async (req) => svc.getRules(req.authUser!))
  fastify.put('/rules', admin, async (req) => svc.saveRules(req.authUser!, svc.rulesSchema.parse(req.body)))
  fastify.get('/deals/:id', read, async (req) => svc.getTransfers(req.authUser!, id(req)))
  fastify.post('/deals/:id', ask, async (req, reply) =>
    reply.status(201).send(await svc.request(req.authUser!, id(req), svc.requestSchema.parse(req.body).toCustomerId)))
  fastify.post('/:id/decide', admin, async (req, reply) => {
    await svc.decide(req.authUser!, id(req), svc.decideSchema.parse(req.body))
    return reply.status(204).send()
  })
}
