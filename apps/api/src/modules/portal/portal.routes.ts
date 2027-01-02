import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import { createSchema } from '../owner-requests/owner-requests.service.js'
import * as svc from './portal.service.js'

const Key = z.object({ token: z.string().min(20).max(100), digits: z.string().min(6).max(40) })
const Id = z.object({ id: z.string().min(1).max(40) })

export async function portalRoutes(fastify: FastifyInstance) {
  const staff = (action: 'read' | 'update') => ({ preHandler: [authenticate, requirePermission('customers', action), requirePermission('deals', 'read')] })

  fastify.get('/links/:id', staff('read'), async (req) => svc.linkStatus(req.authUser!, Id.parse(req.params).id))
  fastify.post('/links/:id', staff('update'), async (req) => svc.createLink(req.authUser!, Id.parse(req.params).id))
  fastify.delete('/links/:id', staff('update'), async (req) => svc.revokeLink(req.authUser!, Id.parse(req.params).id))

  // Public: POST so the token and digits stay out of addresses and logs.
  fastify.post('/open', async (req, reply) => {
    const { token, digits } = Key.parse(req.body)
    reply.header('cache-control', 'no-store')
    return svc.statement(token, digits)
  })
  fastify.post('/request', async (req) => {
    const { token, digits, dealNumber, description } = Key.extend({
      dealNumber: z.string().max(60), description: z.string().trim().min(5).max(1000),
    }).parse(req.body)
    return svc.requestMaintenance(token, digits, dealNumber, description)
  })
  fastify.post('/owner-request', async (req) => {
    const { token, digits, dealNumber } = Key.extend({ dealNumber: z.string().max(60) }).parse(req.body)
    return svc.requestOwner(token, digits, dealNumber, createSchema.parse(req.body))
  })
  fastify.post('/document', async (req) => {
    const { token, digits, documentId } = Key.extend({ documentId: z.string().max(40) }).parse(req.body)
    return svc.documentUrl(token, digits, documentId)
  })
}
