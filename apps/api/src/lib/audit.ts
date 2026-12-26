import type { AuditAction, Prisma } from '@prisma/client'
import type { AuthUser } from '../types/auth.js'

/**
 * Write an audit record on the caller's transaction, so the change and its
 * record commit or roll back together. Never pass passwords or tokens.
 */
export async function writeAudit(
  tx: Prisma.TransactionClient,
  actor: Pick<AuthUser, 'userId' | 'organizationId'>,
  action: AuditAction,
  entityType: string,
  entityId: string,
  before?: Prisma.InputJsonValue,
  after?: Prisma.InputJsonValue,
) {
  await tx.auditLog.create({
    data: {
      organizationId: actor.organizationId,
      actorId: actor.userId,
      action,
      entityType,
      entityId,
      before,
      after,
    },
  })
}
