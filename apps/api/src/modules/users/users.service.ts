import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { UserRole, UserStatus } from '@prisma/client'
import type {
  InviteUserInput,
  UpdateUserInput,
  UpdateMyProfileInput,
  ListUsersQuery,
} from './users.schema.js'
import { isOwner, rightsOf } from '../../lib/permissions.js'
import { writeAudit } from '../../lib/audit.js'
import { deleteAuthUser, getSupabaseAdmin } from '../../lib/supabase.js'
import type { AuthUser } from '../../types/auth.js'

// ─── Helpers ──────────────────────────────────────────────────────────────────

export class NotFoundError extends Error {
  readonly statusCode = 404
  constructor(msg: string) { super(msg); this.name = 'NotFoundError' }
}
export class ConflictError extends Error {
  readonly statusCode = 409
  constructor(msg: string) { super(msg); this.name = 'ConflictError' }
}
export class ForbiddenError extends Error {
  readonly statusCode = 403
  constructor(msg: string) { super(msg); this.name = 'ForbiddenError' }
}

function userSelect() {
  return {
    id: true,
    email: true,
    role: true,
    status: true,
    organizationId: true,
    lastLoginAt: true,
    createdAt: true,
    updatedAt: true,
    profile: {
      select: {
        firstName: true,
        lastName: true,
        phone: true,
        whatsapp: true,
        avatarUrl: true,
        title: true,
        bio: true,
      },
    },
    teamMemberships: {
      select: {
        isLead: true,
        team: { select: { id: true, name: true } },
      },
    },
  } satisfies Prisma.UserSelect
}

function assertSameOrg(actor: AuthUser, targetOrgId: string): void {
  if (actor.organizationId !== targetOrgId) {
    throw new ForbiddenError('Cross-tenant access denied')
  }
}

/**
 * Someone who is not the owner may manage only people, and hand out only roles,
 * that hold nothing they do not hold themselves. Otherwise user management would be a way up.
 */
async function assertWithinReach(actor: AuthUser, ...roles: UserRole[]): Promise<void> {
  if (isOwner(actor.role)) return
  const org = await prisma.organization.findUnique({ where: { id: actor.organizationId }, select: { settings: true } })
  const mine = new Set(rightsOf(actor.role, org?.settings))
  for (const role of roles) {
    if (isOwner(role) || rightsOf(role, org?.settings).some((r) => !mine.has(r))) {
      throw new ForbiddenError('You cannot manage an account with more access than yours')
    }
  }
}

// ─── List Users ───────────────────────────────────────────────────────────────

export async function listUsers(actor: AuthUser, query: ListUsersQuery) {
  const { page, limit, role, status, search, teamId } = query
  const skip = (page - 1) * limit

  const where = {
    organizationId: actor.organizationId,
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
    ...(teamId
      ? { teamMemberships: { some: { teamId } } }
      : {}),
    ...(search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' as const } },
            {
              profile: {
                OR: [
                  { firstName: { contains: search, mode: 'insensitive' as const } },
                  { lastName: { contains: search, mode: 'insensitive' as const } },
                ],
              },
            },
          ],
        }
      : {}),
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: { ...userSelect(), _count: { select: { assignedLeads: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ])

  return {
    data: users.map((u) => ({ ...u, team: u.teamMemberships[0]?.team ?? null })),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

// ─── Get User ─────────────────────────────────────────────────────────────────

export async function getUser(actor: AuthUser, userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: userSelect(),
  })
  if (!user) throw new NotFoundError('User not found')
  assertSameOrg(actor, user.organizationId)
  return user
}

// ─── Invite User ──────────────────────────────────────────────────────────────

export async function inviteUser(actor: AuthUser, input: InviteUserInput) {
  const email = input.email.toLowerCase()

  // One sign-in identity per email: never link an address another organization owns.
  const existing = await prisma.user.findFirst({
    where: { email },
    select: { id: true, organizationId: true, status: true, authUserId: true },
  })
  const resend = existing?.organizationId === actor.organizationId && existing.status === UserStatus.INVITED
  if (existing && !resend) throw new ConflictError('Email already registered')
  const current = resend ? await prisma.user.findUnique({ where: { id: existing.id }, select: { role: true } }) : null
  await assertWithinReach(actor, input.role as UserRole, ...(current ? [current.role] : []))

  if (input.teamId) {
    const team = await prisma.team.findFirst({
      where: { id: input.teamId, organizationId: actor.organizationId },
      select: { id: true },
    })
    if (!team) throw new NotFoundError('Team not found')
  }

  const auth = getSupabaseAdmin().auth.admin
  // Re-inviting replaces the unaccepted identity, which invalidates the old link.
  if (resend && existing.authUserId) await deleteAuthUser(existing.authUserId)

  const { data, error } = await auth.inviteUserByEmail(email, { redirectTo: inviteRedirectUrl() })
  if (error || !data.user) {
    throw new ConflictError(`Invitation could not be sent: ${error?.message ?? 'no user returned'}`)
  }
  const authUserId = data.user.id

  try {
    return await prisma.$transaction(async (tx) => {
      const profile = {
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone ?? null,
        title: input.title ?? null,
      }
      const user = resend
        ? await tx.user.update({
            where: { id: existing.id },
            data: { authUserId, role: input.role, invitedAt: new Date(), profile: { update: profile } },
            select: userSelect(),
          })
        : await tx.user.create({
            data: {
              organizationId: actor.organizationId,
              authUserId,
              email,
              role: input.role,
              status: UserStatus.INVITED,
              invitedAt: new Date(),
              profile: { create: profile },
            },
            select: userSelect(),
          })

      if (input.teamId) {
        await tx.teamMember.upsert({
          where: { teamId_userId: { teamId: input.teamId, userId: user.id } },
          create: { teamId: input.teamId, userId: user.id, isLead: false },
          update: {},
        })
      }
      await writeAudit(tx, actor, resend ? 'UPDATE' : 'CREATE', 'UserInvitation', user.id, undefined, { email, role: input.role })
      return user
    })
  } catch (err) {
    await deleteAuthUser(authUserId).catch(() => undefined)
    throw err
  }
}

function inviteRedirectUrl() {
  const base = process.env['NEXT_PUBLIC_APP_URL'] || process.env['APP_URL'] || 'http://localhost:3000'
  return `${base.replace(/\/$/, '')}/accept-invite`
}

// ─── Update User (admin) ──────────────────────────────────────────────────────

export async function updateUser(
  actor: AuthUser,
  userId: string,
  input: UpdateUserInput,
) {
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, organizationId: true, role: true, status: true },
  })
  if (!target) throw new NotFoundError('User not found')
  assertSameOrg(actor, target.organizationId)

  if (target.role === UserRole.SUPER_ADMIN && actor.role !== UserRole.SUPER_ADMIN) {
    throw new ForbiddenError('Cannot modify a platform administrator')
  }

  // Prevent downgrading another COMPANY_ADMIN unless you are one
  if (
    target.role === UserRole.COMPANY_ADMIN &&
    actor.role !== UserRole.COMPANY_ADMIN &&
    actor.role !== UserRole.SUPER_ADMIN
  ) {
    throw new ForbiddenError('Cannot modify another COMPANY_ADMIN')
  }

  // Prevent self-demotion (company admin only check)
  if (
    actor.userId === userId &&
    input.role &&
    input.role !== UserRole.COMPANY_ADMIN &&
    actor.role === UserRole.COMPANY_ADMIN
  ) {
    throw new ForbiddenError('Cannot demote yourself')
  }

  if (!isOwner(actor.role) && actor.userId === userId && input.role && input.role !== target.role) {
    throw new ForbiddenError('Cannot change your own role')
  }
  await assertWithinReach(actor, target.role, ...(input.role ? [input.role as UserRole] : []))

  const { firstName, lastName, phone, whatsapp, title, bio, ...userFields } = input

  if (userFields.status && target.status === UserStatus.INVITED && userFields.status === UserStatus.ACTIVE) {
    throw new ConflictError('An invited user becomes active by accepting the invitation')
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
    where: { id: userId },
    data: {
      ...userFields,
      profile: {
        update: {
          ...(firstName !== undefined ? { firstName } : {}),
          ...(lastName !== undefined ? { lastName } : {}),
          ...(phone !== undefined ? { phone } : {}),
          ...(whatsapp !== undefined ? { whatsapp } : {}),
          ...(title !== undefined ? { title } : {}),
          ...(bio !== undefined ? { bio } : {}),
        },
      },
    },
    select: userSelect(),
    })
    if (userFields.role || userFields.status) {
      await writeAudit(tx, actor, 'UPDATE', 'User', userId,
        { role: target.role, status: target.status }, { role: user.role, status: user.status })
    }
    return user
  })

  return updated
}

// ─── Update My Profile ────────────────────────────────────────────────────────

export async function updateMyProfile(
  actor: AuthUser,
  input: UpdateMyProfileInput,
) {
  const { firstName, lastName, phone, whatsapp, title, bio } = input

  const updated = await prisma.user.update({
    where: { id: actor.userId },
    data: {
      profile: {
        update: {
          ...(firstName !== undefined ? { firstName } : {}),
          ...(lastName !== undefined ? { lastName } : {}),
          ...(phone !== undefined ? { phone } : {}),
          ...(whatsapp !== undefined ? { whatsapp } : {}),
          ...(title !== undefined ? { title } : {}),
          ...(bio !== undefined ? { bio } : {}),
        },
      },
    },
    select: userSelect(),
  })

  return updated
}

// ─── Deactivate / Reactivate ──────────────────────────────────────────────────

export async function setUserStatus(
  actor: AuthUser,
  userId: string,
  status: UserStatus,
) {
  if (actor.userId === userId) {
    throw new ForbiddenError('Cannot change your own status')
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, organizationId: true, role: true, status: true },
  })
  if (!target) throw new NotFoundError('User not found')
  assertSameOrg(actor, target.organizationId)
  if (target.role === UserRole.SUPER_ADMIN && actor.role !== UserRole.SUPER_ADMIN) {
    throw new ForbiddenError('Cannot modify a platform administrator')
  }
  await assertWithinReach(actor, target.role)
  if (status === UserStatus.ACTIVE && target.status === UserStatus.INVITED) {
    throw new ConflictError('An invited user becomes active by accepting the invitation')
  }

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({ where: { id: userId }, data: { status }, select: userSelect() })
    await writeAudit(tx, actor, 'STATUS_CHANGE', 'User', userId, { status: target.status }, { status })
    return user
  })
}

// ─── Reset Password (admin) ───────────────────────────────────────────────────

export async function adminResetPassword(
  actor: AuthUser,
  userId: string,
  newPassword: string,
) {
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, organizationId: true, role: true, authUserId: true },
  })
  if (!target) throw new NotFoundError('User not found')
  assertSameOrg(actor, target.organizationId)
  if (target.role === UserRole.SUPER_ADMIN && actor.role !== UserRole.SUPER_ADMIN) {
    throw new ForbiddenError('Cannot modify a platform administrator')
  }
  await assertWithinReach(actor, target.role)
  if (!target.authUserId) throw new ConflictError('User has no sign-in account; send an invitation')

  // Supabase owns credentials. Account status is deliberately left unchanged.
  const { error } = await getSupabaseAdmin().auth.admin.updateUserById(target.authUserId, { password: newPassword })
  if (error) throw new ConflictError(`Password reset failed: ${error.message}`)

  await prisma.$transaction((tx) => writeAudit(tx, actor, 'UPDATE', 'UserPassword', userId))
}
