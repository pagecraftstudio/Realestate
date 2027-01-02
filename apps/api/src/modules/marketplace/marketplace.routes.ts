import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import * as svc from './marketplace.service.js'

const id = (req: FastifyRequest) => (req.params as { id: string }).id

async function platformOnly(req: FastifyRequest, reply: FastifyReply) {
  if (req.authUser?.role !== 'SUPER_ADMIN') return reply.status(403).send({ error: 'Forbidden' })
}

export async function marketplaceRoutes(fastify: FastifyInstance) {
  // Company side
  const read = { preHandler: [authenticate, requirePermission('units', 'read')] }
  const publish = { preHandler: [authenticate, requirePermission('units', 'update')] }
  const owner = { preHandler: [authenticate, requirePermission('settings', 'update')] }
  fastify.get('/profile', read, async (req) => svc.getProfile(req.authUser!))
  fastify.put('/profile', owner, async (req) => svc.saveProfile(req.authUser!, svc.profileSchema.parse(req.body)))
  fastify.get('/listings', read, async (req) => svc.companyListings(req.authUser!))
  fastify.post('/units/:id/submit', publish, async (req) => svc.submit(req.authUser!, id(req)))
  fastify.post('/units/:id/unpublish', publish, async (req, reply) => { await svc.unpublish(req.authUser!, id(req)); return reply.status(204).send() })

  // Public, no sign-in
  fastify.get('/public', async (req) => svc.publicListings(svc.publicQuery.parse(req.query).page))
  fastify.get('/public/:id', async (req) => svc.publicListing(id(req)))

  fastify.post('/public/:id/inquiry', async (req, reply) => {
    await svc.inquire(id(req), svc.inquirySchema.parse(req.body))
    return reply.status(204).send()
  })

  // MALAKY Studio
  const platform = { preHandler: [authenticate, platformOnly] }
  fastify.get('/platform/listings', platform, async (req) =>
    svc.queue(z.object({ status: z.string().max(30).default('PENDING_REVIEW') }).parse(req.query).status))
  fastify.post('/platform/listings/:id', platform, async (req, reply) => {
    await svc.moderate(req.authUser!, id(req), svc.moderateSchema.parse(req.body))
    return reply.status(204).send()
  })
  fastify.get('/platform/companies', platform, async () => svc.companies())
  fastify.patch('/platform/companies/:id', platform, async (req, reply) => {
    await svc.setCompany(req.authUser!, id(req), svc.platformOrgSchema.parse(req.body))
    return reply.status(204).send()
  })
}
