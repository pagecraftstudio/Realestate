import type { FastifyInstance, FastifyReply } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import * as svc from './templates.service.js'

const Params = z.object({ kind: z.enum(svc.KINDS) })

const send = (reply: FastifyReply, file: Buffer, name: string) =>
  reply
    .header('content-type', svc.DOCX)
    .header('content-disposition', `attachment; filename*=UTF-8''${encodeURIComponent(name)}`)
    .send(file)

export async function templatesRoutes(fastify: FastifyInstance) {
  const manage = { preHandler: [authenticate, requirePermission('settings', 'manage')] }

  fastify.get('/', { preHandler: [authenticate] }, async (req) => svc.listTemplates(req.authUser!.organizationId))

  fastify.post('/:kind', manage, async (req) => {
    const { kind } = Params.parse(req.params)
    const data = await req.file()
    if (!data) throw new svc.TemplateError('No file uploaded')
    return svc.saveTemplate(req.authUser!, kind, await data.toBuffer(), data.filename)
  })

  fastify.delete('/:kind', manage, async (req) => svc.removeTemplate(req.authUser!, Params.parse(req.params).kind))

  fastify.get('/:kind/file', manage, async (req, reply) => {
    const { kind } = Params.parse(req.params)
    return send(reply, await svc.templateFile(req.authUser!.organizationId, kind), `${kind}-template.docx`)
  })

  fastify.get<{ Params: { id: string } }>('/contract/fill/:id', { preHandler: [authenticate, requirePermission('deals', 'read')] }, async (req, reply) => {
    const { file, name } = await svc.fillContract(req.authUser!, req.params.id)
    return send(reply, file, name)
  })

  fastify.get<{ Params: { id: string } }>('/reservation/fill/:id', { preHandler: [authenticate, requirePermission('reservations', 'read')] }, async (req, reply) => {
    const { file, name } = await svc.fillReservation(req.authUser!, req.params.id)
    return send(reply, file, name)
  })
}
