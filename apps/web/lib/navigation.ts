import type { ElementType } from 'react'
import {
  LayoutDashboard,
  TrendingUp,
  Users,
  UserCheck,
  ShieldCheck,
  GitBranch,
  Wand2,
  DoorOpen,
  FileText,
  BookMarked,
  Handshake,
  FileSignature,
  Building2,
  LayoutGrid,
  CreditCard,
  Landmark,
  Receipt,
  BadgeDollarSign,
  CheckSquare,
  CalendarDays,
  MessageSquare,
  Megaphone,
  BarChart3,
  UsersRound,
  Settings,
  Share2,
  Upload,
  Wrench,
  KeyRound,
} from 'lucide-react'
import { can, canAny, type PermissionMap, type PermissionRequirement } from './rbac'

export interface NavItemConfig {
  id:         string
  labelKey:   string
  href:       string
  icon:       ElementType
  permission?: PermissionRequirement
  anyOf?:     PermissionRequirement[]
}

export interface NavGroupConfig {
  id:       string
  labelKey: string
  items:    NavItemConfig[]
}

/**
 * Single source of truth for ABLAJ sidebar navigation.
 * Permissions strictly mirror apps/api/src/lib/rbac.ts and route preHandlers.
 */
export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'overview',
    labelKey: 'groups.overview',
    items: [
      { id: 'dashboard', labelKey: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
      {
        id: 'account',
        labelKey: 'account',
        href: '/account',
        icon: UserCheck,
      },
      {
        id: 'analytics',
        labelKey: 'analytics',
        href: '/analytics',
        icon: TrendingUp,
        permission: { resource: 'analytics', action: 'read' },
      },
    ],
  },
  {
    id: 'sales',
    labelKey: 'groups.sales',
    items: [
      {
        id: 'leads',
        labelKey: 'leads',
        href: '/leads',
        icon: Users,
        permission: { resource: 'leads', action: 'read' },
      },
      {
        id: 'customers',
        labelKey: 'customers',
        href: '/customers',
        icon: UserCheck,
        permission: { resource: 'customers', action: 'read' },
      },
      {
        id: 'pipeline',
        labelKey: 'pipeline',
        href: '/pipeline',
        icon: GitBranch,
        permission: { resource: 'deals', action: 'read' },
      },
      {
        id: 'viewings',
        labelKey: 'viewings',
        href: '/viewings',
        icon: DoorOpen,
        permission: { resource: 'viewings', action: 'read' },
      },
      {
        id: 'offers',
        labelKey: 'offers',
        href: '/offers',
        icon: FileText,
        permission: { resource: 'offers', action: 'read' },
      },
      {
        id: 'reservations',
        labelKey: 'reservations',
        href: '/reservations',
        icon: BookMarked,
        permission: { resource: 'reservations', action: 'read' },
      },
      {
        id: 'deals',
        labelKey: 'deals',
        href: '/deals',
        icon: Handshake,
        permission: { resource: 'deals', action: 'read' },
      },
      {
        id: 'contracts',
        labelKey: 'contracts',
        href: '/contracts',
        icon: FileSignature,
        permission: { resource: 'contracts', action: 'read' },
      },
    ],
  },
  {
    id: 'inventory',
    labelKey: 'groups.inventory',
    items: [
      {
        id: 'leases',
        labelKey: 'leases',
        href: '/leases',
        icon: KeyRound,
        permission: { resource: 'deals', action: 'read' },
      },
      {
        id: 'maintenance',
        labelKey: 'maintenance',
        href: '/maintenance',
        icon: Wrench,
        permission: { resource: 'units', action: 'update' },
      },
      {
        id: 'projects',
        labelKey: 'projects',
        href: '/projects',
        icon: Building2,
        permission: { resource: 'projects', action: 'read' },
      },
      {
        id: 'units',
        labelKey: 'units',
        href: '/units',
        icon: LayoutGrid,
        permission: { resource: 'units', action: 'read' },
      },
      {
        id: 'import',
        labelKey: 'importData',
        href: '/import',
        icon: Upload,
        permission: { resource: 'units', action: 'create' },
      },
      {
        id: 'property-matching',
        labelKey: 'propertyMatching',
        href: '/property-matching',
        icon: Wand2,
        // apps/api/src/modules/property-matching/property-matching.routes.ts enforces units:read
        permission: { resource: 'units', action: 'read' },
      },
      {
        id: 'marketplace-listings',
        labelKey: 'marketplaceListings',
        href: '/marketplace-listings',
        icon: Share2,
        permission: { resource: 'units', action: 'read' },
      },
    ],
  },
  {
    id: 'finance',
    labelKey: 'groups.finance',
    items: [
      {
        id: 'payments',
        labelKey: 'payments',
        href: '/payments',
        icon: CreditCard,
        permission: { resource: 'payments', action: 'read' },
      },
      {
        id: 'installments',
        labelKey: 'installments',
        href: '/installments',
        icon: Receipt,
        permission: { resource: 'installments', action: 'read' },
      },
      {
        id: 'cheques',
        labelKey: 'cheques',
        href: '/cheques',
        icon: Landmark,
        permission: { resource: 'payments', action: 'read' },
      },
      {
        id: 'commissions',
        labelKey: 'commissions',
        href: '/commissions',
        icon: BadgeDollarSign,
        // apps/api/src/modules/commissions/commissions.routes.ts enforces commissions:manage
        permission: { resource: 'commissions', action: 'manage' },
      },
    ],
  },
  {
    id: 'operations',
    labelKey: 'groups.operations',
    items: [
      {
        id: 'tasks',
        labelKey: 'tasks',
        href: '/tasks',
        icon: CheckSquare,
        permission: { resource: 'tasks', action: 'read' },
      },
      {
        id: 'calendar',
        labelKey: 'calendar',
        href: '/calendar',
        icon: CalendarDays,
        anyOf: [
          { resource: 'viewings', action: 'read' },
          { resource: 'tasks', action: 'read' },
        ],
      },
      {
        id: 'communication',
        labelKey: 'communication',
        href: '/communication',
        icon: MessageSquare,
        permission: { resource: 'communications', action: 'read' },
      },
    ],
  },
  {
    id: 'marketing',
    labelKey: 'groups.marketing',
    items: [
      {
        id: 'marketing',
        labelKey: 'marketing',
        href: '/marketing',
        icon: Megaphone,
        permission: { resource: 'campaigns', action: 'read' },
      },
      {
        id: 'reports',
        labelKey: 'reports',
        href: '/reports',
        icon: BarChart3,
        permission: { resource: 'analytics', action: 'read' },
      },
    ],
  },
  {
    id: 'admin',
    labelKey: 'groups.admin',
    items: [
      {
        id: 'permissions',
        labelKey: 'permissions',
        href: '/permissions',
        icon: ShieldCheck,
        permission: { resource: 'permissions', action: 'manage' },
      },
      {
        id: 'team',
        labelKey: 'team',
        href: '/team',
        icon: UsersRound,
        permission: { resource: 'users', action: 'read' },
      },
      {
        id: 'settings',
        labelKey: 'settings',
        href: '/settings',
        icon: Settings,
        permission: { resource: 'settings', action: 'read' },
      },
    ],
  },
]

export const ROUTE_LABEL_KEYS: Record<string, string> = {
  import: 'importData',
  dashboard: 'dashboard',
  analytics: 'analytics',
  leads: 'leads',
  customers: 'customers',
  pipeline: 'pipeline',
  'property-matching': 'propertyMatching',
  viewings: 'viewings',
  offers: 'offers',
  reservations: 'reservations',
  deals: 'deals',
  contracts: 'contracts',
  projects: 'projects',
  buildings: 'buildings',
  units: 'units',
  payments: 'payments',
  installments: 'installments',
  cheques: 'cheques',
  maintenance: 'maintenance',
  leases: 'leases',
  commissions: 'commissions',
  tasks: 'tasks',
  calendar: 'calendar',
  communication: 'communication',
  marketing: 'marketing',
  reports: 'reports',
  team: 'team',
  permissions: 'permissions',
  settings: 'settings',
}

export function isNavItemVisible(item: NavItemConfig, role: string | null | undefined, permissions?: PermissionMap): boolean {
  if (item.anyOf) return canAny(role, item.anyOf, permissions)
  if (item.permission) return can(role, item.permission.resource, item.permission.action, permissions)
  return true
}

export function getVisibleNavGroups(role: string | null | undefined, permissions?: PermissionMap): NavGroupConfig[] {
  return NAV_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => isNavItemVisible(item, role, permissions)),
    }))
    .filter((group) => group.items.length > 0)
}

export function isNavRouteActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/' || pathname === '/dashboard'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function formatBreadcrumbSegment(
  segment: string,
  translateNav: (key: string) => string,
  translateShell: (key: string) => string,
): string {
  const key = ROUTE_LABEL_KEYS[segment]
  if (key) return translateNav(key)
  if (segment === 'new') return translateShell('breadcrumbNew')
  if (segment === 'edit') return translateShell('breadcrumbEdit')
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(segment) || segment.length > 16) {
    return translateShell('breadcrumbDetails')
  }
  return decodeURIComponent(segment)
}
