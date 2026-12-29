import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import type { AuthUser } from '../../types/auth.js'
import { buildTemplate, MAX_FILE_BYTES } from './import.sheet.js'
import { listImports, runImport, undoImport } from './import.service.js'
import { AppError } from './import.types.js'

export async function importRoutes(fastify: FastifyInstance): Promise<void> {
  const preHandler = [
    authenticate,
    requirePermission('projects', 'create'),
    requirePermission('units', 'create'),
    requirePermission('customers', 'create'),
    requirePermission('deals', 'create'),
    requirePermission('payments', 'create'),
  ]

  const actorOf = (request: object) => (request as { authUser: AuthUser }).authUser
  const canUndo = [
    authenticate,
    requirePermission('projects', 'delete'),
    requirePermission('units', 'delete'),
    requirePermission('customers', 'delete'),
    requirePermission('deals', 'delete'),
    requirePermission('payments', 'delete'),
  ]

  fastify.get('/history', { preHandler }, async (request) => listImports(actorOf(request).organizationId))

  fastify.post<{ Params: { id: string } }>('/:id/undo', { preHandler: canUndo }, async (request, reply) => {
    await undoImport(actorOf(request), request.params.id)
    return reply.send({ undone: true })
  })

  fastify.get<{ Querystring: { lang?: string } }>('/template', { preHandler }, async (request, reply) => {
    const lang = request.query.lang === 'ar' ? 'ar' : 'en'
    return reply
      .header('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      .header('content-disposition', `attachment; filename="ablaj-import-${lang}.xlsx"`)
      .send(await buildTemplate(lang))
  })

  // POST /import checks the file; POST /import?commit=true saves it.
  fastify.post<{ Querystring: { commit?: string } }>('/', { preHandler }, async (request, reply) => {
    const upload = await request.file({ limits: { fileSize: MAX_FILE_BYTES } })
    if (!upload) throw new AppError('invalidFile')
    let file: Buffer
    try {
      file = await upload.toBuffer()
    } catch {
      throw new AppError('tooLarge')
    }
    return reply.send(await runImport(actorOf(request), file, request.query.commit === 'true'))
  })
}
