import type { FastifyInstance, FastifyRequest } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import * as svc from './charges.service.js'

const id = (req: FastifyRequest) => (req.params as { id: string }).id

export async function chargesRoutes(fastify: FastifyInstance) {
  const read = { preHandler: [authenticate, requirePermission('payments', 'read')] }
  const money = { preHandler: [authenticate, requirePermission('payments', 'create')] }
  const setup = { preHandler: [authenticate, requirePermission('settings', 'update')] }

  fastify.get('/types', read, async (req) => svc.listTypes(req.authUser!))
  fastify.post('/types', setup, async (req, reply) => reply.status(201).send(await svc.createType(req.authUser!, svc.typeSchema.parse(req.body))))
  fastify.delete('/types/:id', setup, async (req, reply) => { await svc.retireType(req.authUser!, id(req)); return reply.status(204).send() })

  fastify.get('/deals/:id', read, async (req) => svc.listCharges(req.authUser!, id(req)))
  fastify.post('/deals/:id', money, async (req) => svc.bill(req.authUser!, id(req), svc.billSchema.parse(req.body)))
  fastify.post('/:id/pay', money, async (req, reply) => { await svc.pay(req.authUser!, id(req), svc.paySchema.parse(req.body)); return reply.status(204).send() })
  fastify.post('/:id/undo', money, async (req, reply) => { await svc.undo(req.authUser!, id(req)); return reply.status(204).send() })
}
