import { UserRole } from '@prisma/client'
import { can, defaultPermissions, type Action, type PermissionMap, type Resource } from './rbac.js'

/**
 * The rights a company can hand out. Each id is one tick box; its pairs are what the routes check.
 * Resources not listed (notifications, orgs) keep their built-in defaults.
 */
const crud = (name: Resource, actions: Action[] = ['read', 'create', 'update', 'delete']) =>
  Object.fromEntries(actions.map((a) => [`${name}.${a}`, [[name, a]]])) as Record<string, [Resource, Action][]>
const inventory = (a: Action) => (['projects', 'buildings', 'floors', 'units'] as const).map((r) => [r, a] as [Resource, Action])

export const RIGHTS: Record<string, [Resource, Action][]> = {
  ...crud('leads'),
  ...crud('customers'),
  ...crud('viewings'),
  ...crud('offers'),
  ...crud('reservations', ['read', 'create', 'update']),
  ...crud('deals'),
  ...crud('contracts'),
  'inventory.read': inventory('read'),
  'inventory.create': inventory('create'),
  'inventory.update': inventory('update'),
  'inventory.delete': inventory('delete'),
  ...crud('tasks'),
  ...crud('documents'),
  ...crud('communications', ['read', 'create']),
  ...crud('campaigns'),
  'collections.manage': [['payments', 'manage'], ['installments', 'manage'], ['payment-plans', 'manage']],
  'commissions.manage': [['commissions', 'manage']],
  'analytics.read': [['analytics', 'read']],
  'audit-logs.read': [['audit-logs', 'read']],
  'users.read': [['users', 'read']],
  'users.manage': [['users', 'manage']],
  'teams.manage': [['teams', 'manage']],
  'settings.manage': [['settings', 'manage']],
  'permissions.manage': [['permissions', 'manage']],
}

/** The owner always has everything and cannot be edited. */
export const EDITABLE_ROLES: UserRole[] = [
  'SALES_MANAGER', 'SALES_AGENT', 'MARKETING_MANAGER', 'ACCOUNTANT', 'PROPERTY_MANAGER', 'VIEWER',
]

export const isOwner = (role: UserRole) => role === UserRole.COMPANY_ADMIN || role === UserRole.SUPER_ADMIN

/** The company's saved tick boxes per role, from Organization.settings. */
export type RoleRights = Partial<Record<UserRole, string[]>>
export const savedRights = (settings: unknown): RoleRights =>
  (settings as { rolePermissions?: RoleRights } | null | undefined)?.rolePermissions ?? {}

export function permissionsFor(role: UserRole, settings: unknown): PermissionMap {
  const base = defaultPermissions(role)
  const chosen = EDITABLE_ROLES.includes(role) ? savedRights(settings)[role] : undefined
  if (!chosen) return base

  const listed = new Set(Object.values(RIGHTS).flat().map(([r]) => r))
  const map: PermissionMap = Object.fromEntries(Object.entries(base).filter(([r]) => !listed.has(r as Resource)))
  for (const id of chosen) {
    for (const [resource, action] of RIGHTS[id] ?? []) (map[resource] ??= []).push(action)
  }
  return map
}

export function rightsOf(role: UserRole, settings: unknown): string[] {
  const actor = { role, permissions: permissionsFor(role, settings) }
  return Object.keys(RIGHTS).filter((id) => RIGHTS[id]!.every(([r, a]) => can(actor, r, a)))
}
