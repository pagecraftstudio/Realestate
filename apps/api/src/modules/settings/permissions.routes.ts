import type { FastifyInstance } from 'fastify'
import { UserRole } from '@prisma/client'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { requirePermission } from '../../middleware/rbac.js'
import { RIGHTS } from '../../lib/permissions.js'
import { getPermissions, setRolePermissions } from './permissions.service.js'

const Body = z.object({ rights: z.array(z.string().refine((id) => Object.hasOwn(RIGHTS, id))).max(200).nullable() })
const Params = z.object({ role: z.nativeEnum(UserRole) })

export async function permissionsRoutes(fastify: FastifyInstance): Promise<void> {
  const preHandler = [authenticate, requirePermission('permissions', 'manage')]

  fastify.get('/', { preHandler }, async (req) => getPermissions(req.authUser!))

  fastify.put('/:role', { preHandler }, async (req) =>
    setRolePermissions(req.authUser!, Params.parse(req.params).role, Body.parse(req.body).rights))
}
