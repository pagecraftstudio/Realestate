import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import { chequeStatusSchema, createChequeSchema, listChequesQuerySchema, replaceChequeSchema } from './cheques.schema.js'
import * as svc from './cheques.service.js'

export async function chequesRoutes(fastify: FastifyInstance) {
  // Cheques are money: same permission as payments.
  const preHandler = [authenticate, requirePermission('payments', 'manage')]

  fastify.get('/', { preHandler }, async (req) => svc.listCheques(req.authUser!, listChequesQuerySchema.parse(req.query)))

  fastify.post('/', { preHandler }, async (req, reply) =>
    reply.status(201).send(await svc.createCheque(req.authUser!, createChequeSchema.parse(req.body))))

  fastify.post('/:id/status', { preHandler }, async (req) =>
    svc.setChequeStatus(req.authUser!, (req.params as { id: string }).id, chequeStatusSchema.parse(req.body)))

  fastify.post('/:id/replace', { preHandler }, async (req, reply) =>
    reply.status(201).send(await svc.replaceCheque(req.authUser!, (req.params as { id: string }).id, replaceChequeSchema.parse(req.body))))
}
