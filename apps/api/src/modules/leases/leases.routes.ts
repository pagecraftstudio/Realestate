import type { FastifyInstance, FastifyRequest } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import * as svc from './leases.service.js'

const id = (req: FastifyRequest) => (req.params as { id: string }).id

export async function leasesRoutes(fastify: FastifyInstance) {
  const read = { preHandler: [authenticate, requirePermission('deals', 'read')] }
  const edit = { preHandler: [authenticate, requirePermission('deals', 'update')] }
  const money = { preHandler: [authenticate, requirePermission('payments', 'create')] }

  fastify.get('/', read, async (req) => svc.runningLeases(req.authUser!))
  fastify.get('/deals/:id', read, async (req) => svc.dealLeases(req.authUser!, id(req)))
  fastify.post('/deals/:id', edit, async (req, reply) => reply.status(201).send(await svc.createLease(req.authUser!, id(req), svc.leaseSchema.parse(req.body))))
  fastify.post('/:id/end', edit, async (req, reply) => { await svc.endLease(req.authUser!, id(req), svc.endSchema.parse(req.body).endDate); return reply.status(204).send() })
  fastify.post('/:id/deposit', money, async (req, reply) => { await svc.returnDeposit(req.authUser!, id(req), svc.depositSchema.parse(req.body).returned); return reply.status(204).send() })
  fastify.post('/dues/:id/pay', money, async (req, reply) => { await svc.payRent(req.authUser!, id(req), svc.paySchema.parse(req.body)); return reply.status(204).send() })
  fastify.post('/dues/:id/undo', money, async (req, reply) => { await svc.undoRent(req.authUser!, id(req)); return reply.status(204).send() })
}
