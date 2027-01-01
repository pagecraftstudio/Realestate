import type { FastifyInstance, FastifyRequest } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import * as svc from './handover.service.js'

const params = (req: FastifyRequest) => req.params as { dealId: string; defectId: string }

export async function handoverRoutes(fastify: FastifyInstance) {
  const read = { preHandler: [authenticate, requirePermission('deals', 'read')] }
  const write = { preHandler: [authenticate, requirePermission('deals', 'update')] }

  fastify.get('/:dealId', read, async (req) => svc.getHandover(req.authUser!, params(req).dealId))
  fastify.put('/:dealId/checklist', write, async (req, reply) => {
    await svc.saveChecklist(req.authUser!, params(req).dealId, svc.checklistSchema.parse(req.body))
    return reply.status(204).send()
  })
  fastify.post('/:dealId/defects', write, async (req, reply) =>
    reply.status(201).send(await svc.addDefect(req.authUser!, params(req).dealId, svc.defectSchema.parse(req.body))))
  fastify.patch('/:dealId/defects/:defectId', write, async (req, reply) => {
    await svc.setDefectFixed(req.authUser!, params(req).dealId, params(req).defectId, svc.fixSchema.parse(req.body).fixed)
    return reply.status(204).send()
  })
  fastify.post('/:dealId/complete', write, async (req, reply) => {
    await svc.completeHandover(req.authUser!, params(req).dealId, svc.completeSchema.parse(req.body))
    return reply.status(204).send()
  })
}
