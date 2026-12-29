/**
 * Read-only frontend mirror of backend RBAC matrix.
 * Source of truth: apps/api/src/lib/rbac.ts
 *
 * UI visibility MUST mirror backend authorization and MUST NOT grant access
 * beyond backend rules. Never enforce security solely in the browser.
 */

export type UserRole =
  | 'SUPER_ADMIN'
  | 'COMPANY_ADMIN'
  | 'SALES_MANAGER'
  | 'SALES_AGENT'
  | 'MARKETING_MANAGER'
  | 'ACCOUNTANT'
  | 'PROPERTY_MANAGER'
  | 'VIEWER'

export type Resource =
  | 'orgs'
  | 'users'
  | 'teams'
  | 'leads'
  | 'customers'
  | 'projects'
  | 'buildings'
  | 'floors'
  | 'units'
  | 'viewings'
  | 'offers'
  | 'reservations'
  | 'deals'
  | 'payment-plans'
  | 'installments'
  | 'payments'
  | 'commissions'
  | 'tasks'
  | 'notifications'
  | 'communications'
  | 'documents'
  | 'analytics'
  | 'audit-logs'
  | 'campaigns'
  | 'contracts'
  | 'settings'
  | 'permissions'

export type Action = 'create' | 'read' | 'update' | 'delete' | 'manage'

export interface PermissionRequirement {
  resource: Resource
  action:   Action
}

export type PermissionMap = Partial<Record<Resource, Action[]>>

const PERMISSIONS: Record<UserRole, PermissionMap> = {
  SUPER_ADMIN: {
    orgs: ['manage'],
    users: ['manage'],
    settings: ['manage'],
    'audit-logs': ['read'],
    analytics: ['read'],
  },

  COMPANY_ADMIN: {
    users: ['manage'],
    teams: ['manage'],
    leads: ['manage'],
    customers: ['manage'],
    projects: ['manage'],
    buildings: ['manage'],
    floors: ['manage'],
    units: ['manage'],
    viewings: ['manage'],
    offers: ['manage'],
    reservations: ['manage'],
    deals: ['manage'],
    'payment-plans': ['manage'],
    installments: ['manage'],
    payments: ['manage'],
    commissions: ['manage'],
    tasks: ['manage'],
    notifications: ['manage'],
    communications: ['manage'],
    documents: ['manage'],
    analytics: ['read'],
    'audit-logs': ['read'],
    campaigns: ['manage'],
    contracts: ['manage'],
    settings: ['manage'],
    permissions: ['manage'],
  },

  SALES_MANAGER: {
    users: ['read'],
    teams: ['manage'],
    leads: ['manage'],
    customers: ['manage'],
    viewings: ['manage'],
    offers: ['manage'],
    reservations: ['manage'],
    deals: ['manage'],
    contracts: ['create', 'read', 'update'],
    tasks: ['manage'],
    notifications: ['read'],
    communications: ['manage'],
    documents: ['read'],
    analytics: ['read'],
    campaigns: ['read'],
  },

  SALES_AGENT: {
    leads: ['create', 'read', 'update'],
    customers: ['create', 'read', 'update'],
    viewings: ['create', 'read', 'update'],
    offers: ['create', 'read', 'update'],
    reservations: ['create', 'read'],
    deals: ['read'],
    contracts: ['read'],
    tasks: ['create', 'read', 'update'],
    notifications: ['read'],
    communications: ['create', 'read'],
    documents: ['create', 'read'],
  },

  MARKETING_MANAGER: {
    leads: ['read'],
    campaigns: ['manage'],
    analytics: ['read'],
    communications: ['read'],
  },

  ACCOUNTANT: {
    payments: ['manage'],
    installments: ['manage'],
    commissions: ['manage'],
    deals: ['read'],
    contracts: ['read'],
    customers: ['read'],
    analytics: ['read'],
    documents: ['read'],
  },

  PROPERTY_MANAGER: {
    projects: ['manage'],
    buildings: ['manage'],
    floors: ['manage'],
    units: ['manage'],
    documents: ['manage'],
  },

  VIEWER: {
    leads: ['read'],
    customers: ['read'],
    projects: ['read'],
    buildings: ['read'],
    floors: ['read'],
    units: ['read'],
    viewings: ['read'],
    offers: ['read'],
    deals: ['read'],
    analytics: ['read'],
  },
}

function isKnownRole(role: string | null | undefined): role is UserRole {
  if (!role) return false
  return Object.prototype.hasOwnProperty.call(PERMISSIONS, role)
}

function hasAction(allowed: Action[], requested: Action): boolean {
  if (allowed.includes('manage')) return true
  return allowed.includes(requested)
}

/** `permissions` is what the company actually gave this user (from /auth/me); without it, the defaults apply. */
export function can(
  role:         string | null | undefined,
  resource:     Resource,
  action:       Action,
  permissions?: PermissionMap,
): boolean {
  if (!isKnownRole(role)) return false
  const resourcePerms = (permissions ?? PERMISSIONS[role])[resource]
  if (!resourcePerms) return false
  return hasAction(resourcePerms, action)
}

export function canAny(
  role:         string | null | undefined,
  requirements: PermissionRequirement[],
  permissions?: PermissionMap,
): boolean {
  if (requirements.length === 0) return true
  return requirements.some((req) => can(role, req.resource, req.action, permissions))
}
