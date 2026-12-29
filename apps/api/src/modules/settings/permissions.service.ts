import { UserRole } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { ForbiddenError } from '../../lib/rbac.js'
import { lockOrgSettings } from '../../lib/org-settings.js'
import { EDITABLE_ROLES, RIGHTS, isOwner, rightsOf, savedRights } from '../../lib/permissions.js'
import type { AuthUser } from '../../types/auth.js'

function view(actor: AuthUser, settings: unknown) {
  const mine = rightsOf(actor.role, settings)
  return {
    rights: Object.keys(RIGHTS),
    // What this person may tick: the owner anything, others only what they hold.
    grantable: isOwner(actor.role) ? Object.keys(RIGHTS) : mine,
    roles: EDITABLE_ROLES.map((role) => ({
      role,
      rights: rightsOf(role, settings),
      custom: !!savedRights(settings)[role],
      editable: isOwner(actor.role) || role !== actor.role,
    })),
  }
}

export async function getPermissions(actor: AuthUser) {
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: actor.organizationId }, select: { settings: true } })
  return view(actor, org.settings)
}

/** `rights: null` returns the role to its built-in defaults. */
export async function setRolePermissions(actor: AuthUser, role: UserRole, rights: string[] | null) {
  if (!EDITABLE_ROLES.includes(role)) throw new ForbiddenError('The owner role cannot be changed')
  if (!isOwner(actor.role) && role === actor.role) throw new ForbiddenError('You cannot change your own role')

  return prisma.$transaction(async (tx) => {
    const settings = await lockOrgSettings(tx, actor.organizationId)
    const before = rightsOf(role, settings)
    const saved = { ...savedRights(settings) }
    if (rights) saved[role] = Object.keys(RIGHTS).filter((id) => rights.includes(id))
    else delete saved[role]
    const next = { ...settings, rolePermissions: saved }
    const after = rightsOf(role, next)

    if (!isOwner(actor.role)) {
      const mine = new Set(rightsOf(actor.role, settings))
      if (after.some((r) => !before.includes(r) && !mine.has(r))) {
        throw new ForbiddenError('You cannot give a right you do not have')
      }
    }

    await tx.organization.update({ where: { id: actor.organizationId }, data: { settings: next } })
    await writeAudit(tx, actor, 'UPDATE', 'RolePermissions', role, { rights: before }, { rights: after })
    return view(actor, next)
  })
}
