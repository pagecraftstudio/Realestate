import type { ElementType } from 'react'
import {
  LayoutDashboard,
  Building2,
  ClipboardCheck,
  Layers,
  ShieldCheck,
  CreditCard,
  BarChart3,
  Sparkles,
  Megaphone,
  History,
  Settings,
} from 'lucide-react'

export interface AdminNavItem {
  id: string
  labelKey: string
  href: string
  icon: ElementType
  badge?: 'pendingReviews'
}

export interface AdminNavGroup {
  id: string
  labelKey: string
  items: AdminNavItem[]
}

/**
 * Isolated platform control plane navigation for MALAKY Studio.
 * Contains zero tenant CRM navigation items (Leads, Deals, Pipeline, etc.).
 */
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: 'control',
    labelKey: 'nav.groups.control',
    items: [
      { id: 'overview', labelKey: 'nav.overview', href: '/admin', icon: LayoutDashboard },
      { id: 'organizations', labelKey: 'nav.organizations', href: '/admin/organizations', icon: Building2 },
      { id: 'trusted', labelKey: 'nav.trustedOrganizations', href: '/admin/trusted-organizations', icon: ShieldCheck },
    ],
  },
  {
    id: 'marketplace',
    labelKey: 'nav.groups.marketplace',
    items: [
      {
        id: 'moderation',
        labelKey: 'nav.moderation',
        href: '/admin/moderation',
        icon: ClipboardCheck,
        badge: 'pendingReviews',
      },
      { id: 'listings', labelKey: 'nav.listings', href: '/admin/listings', icon: Layers },
      { id: 'featured', labelKey: 'nav.featured', href: '/admin/featured', icon: Sparkles },
      { id: 'analytics', labelKey: 'nav.analytics', href: '/admin/analytics', icon: BarChart3 },
    ],
  },
  {
    id: 'governance',
    labelKey: 'nav.groups.governance',
    items: [
      { id: 'subscriptions', labelKey: 'nav.subscriptions', href: '/admin/subscriptions', icon: CreditCard },
      { id: 'support', labelKey: 'nav.support', href: '/admin/support', icon: Megaphone },
      { id: 'audit', labelKey: 'nav.auditLogs', href: '/admin/audit-logs', icon: History },
      { id: 'settings', labelKey: 'nav.settings', href: '/admin/settings', icon: Settings },
    ],
  },
]
