import type { FastifyRequest, FastifyReply } from 'fastify'
import { verifySupabaseToken } from '../lib/supabase.js'
import { prisma } from '../lib/prisma.js'
import { permissionsFor } from '../lib/permissions.js'
import { collectionRules } from '../lib/collection-rules.js'
import { commissionRules } from '../lib/commission-rules.js'
import { salesRules, reservationRules } from '../lib/sales-rules.js'
import type { AuthUser } from '../types/auth.js'
import type { UserRole } from '@prisma/client'

function isDemoAuthEnabled(): boolean {
  return (
    process.env['ALLOW_DEMO_AUTH'] === 'true' &&
    process.env['NODE_ENV'] !== 'production' &&
    process.env['VERCEL_ENV'] !== 'production'
  )
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthUser
  }
}

export async function authenticate(
  request: FastifyRequest,
  reply:   FastifyReply,
): Promise<void> {
  try {
    const authHeader = request.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.status(401).send({ error: 'Missing authorization token' })
    }

    const accessToken = authHeader.slice(7)

    // Demo identity is opt-in for local development and never available in production.
    if (accessToken === 'demo-token' && isDemoAuthEnabled()) {
      request.authUser = {
        id: 'demo-user-1',
        userId: 'demo-user-1',
        organizationId: 'demo-org-1',
        role: 'COMPANY_ADMIN' as UserRole,
        supabaseUid: 'demo-supabase-uid',
      }
      return
    }

    const supabaseUser = await verifySupabaseToken(accessToken)
    if (!supabaseUser) {
      return reply.status(401).send({ error: 'Invalid or expired token' })
    }

    // Staff identity is the explicit auth_user_id link only. Email and user_metadata
    // are controlled by whoever signs up, so neither may grant membership or a role.
    const appUser = await prisma.user.findFirst({
      where:  {
        authUserId: supabaseUser.id,
        status: 'ACTIVE',
        organization: { status: { notIn: ['SUSPENDED', 'CANCELLED'] } },
      },
      select: { id: true, organizationId: true, role: true, organization: { select: { settings: true } } },
    })

    if (!appUser) {
      return reply.status(401).send({ error: 'User account not found or inactive' })
    }

    request.authUser = {
      id:             appUser.id,
      userId:         appUser.id,
      organizationId: appUser.organizationId,
      role:           appUser.role as UserRole,
      supabaseUid:    supabaseUser.id,
      permissions:    permissionsFor(appUser.role as UserRole, appUser.organization?.settings),
      sales:          salesRules(appUser.organization?.settings),
      holds:          reservationRules(appUser.organization?.settings),
      collections:    collectionRules(appUser.organization?.settings),
      commissions:    commissionRules(appUser.organization?.settings),
    }

    prisma.user.update({
      where: { id: appUser.id },
      data:  { lastLoginAt: new Date() },
    }).catch((err: unknown) => {
      console.warn('[authenticate] Failed to update lastLoginAt:', (err as Error)?.message)
    })

  } catch {
    return reply.status(401).send({ error: 'Unauthorized' })
  }
}
