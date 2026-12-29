'use client'

import { useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import * as RadixDialog from '@radix-ui/react-dialog'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth.store'
import type { AuthUser } from '@/lib/auth'
import { getVisibleNavGroups, isNavRouteActive } from '@/lib/navigation'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { BrandMark } from './brand-mark'
import { useShell } from './shell-provider'

interface AuthUserWithOrg extends AuthUser {
  organization?: {
    id:   string
    name: string
    slug: string
    plan?: string
  }
}

interface NavContentProps {
  collapsed: boolean
  onNavigate?: () => void
}

function SidebarNav({ collapsed, onNavigate }: NavContentProps) {
  const pathname = usePathname()
  const locale = useLocale()
  const tNav = useTranslations('nav')
  const tShell = useTranslations('shell')
  const user = useAuthStore((s) => s.user) as AuthUserWithOrg | null

  const groups = getVisibleNavGroups(user?.role, user?.permissions)
  const tooltipSide = locale === 'ar' ? 'left' : 'right'

  return (
    <nav
      aria-label={tShell('mainNavigation')}
      className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5"
    >
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={collapsed ? undefined : `nav-group-${group.id}`}>
          {!collapsed && (
            <h2
              id={`nav-group-${group.id}`}
              className="mb-1.5 px-2.5 text-[11px] font-medium text-sidebar-foreground/55"
            >
              {tNav(group.labelKey)}
            </h2>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon
              const active = isNavRouteActive(pathname, item.href)
              const label = tNav(item.labelKey)

              const link = (
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  aria-label={collapsed ? label : undefined}
                  className={cn(
                    'sidebar-item relative',
                    active && 'sidebar-item-active',
                    collapsed && 'justify-center px-0 py-2.5',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      active ? 'text-brand-champagne' : 'text-sidebar-foreground/70',
                    )}
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate">{label}</span>}
                </Link>
              )

              return (
                <li key={item.href}>
                  {collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>{link}</TooltipTrigger>
                      <TooltipContent side={tooltipSide} sideOffset={10}>
                        {label}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    link
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </nav>
  )
}

function OrgBanner({ collapsed }: { collapsed: boolean }) {
  const user = useAuthStore((s) => s.user) as AuthUserWithOrg | null
  const orgName = user?.organization?.name
  if (!orgName || collapsed) return null

  return (
    <div className="border-b border-sidebar-border px-4 py-2.5">
      <p className="truncate text-xs font-medium text-sidebar-accent-foreground/90">
        {orgName}
      </p>
      {user?.organization?.plan && (
        <p className="mt-0.5 truncate text-[11px] uppercase tracking-wider text-sidebar-foreground/55">
          {user.organization.plan}
        </p>
      )}
    </div>
  )
}

export function Sidebar() {
  const tShell = useTranslations('shell')
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const {
    collapsed,
    toggleCollapsed,
    mobileOpen,
    setMobileOpen,
    closeMobile,
    restoreMobileFocus,
  } = useShell()

  return (
    <>
      <aside
        className={cn(
          'hidden lg:flex shrink-0 flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out',
          collapsed ? 'w-[68px]' : 'w-[244px]',
        )}
      >
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-sidebar-border px-4',
            collapsed && 'justify-center px-0',
          )}
        >
          <Link
            href="/dashboard"
            className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
            aria-label={tShell('brandName')}
          >
            <BrandMark tone="on-dark" collapsed={collapsed} showSubtitle />
          </Link>
        </div>

        <OrgBanner collapsed={collapsed} />

        <SidebarNav collapsed={collapsed} />

        <div className="shrink-0 border-t border-sidebar-border p-2.5">
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? tShell('expandSidebar') : tShell('collapseSidebar')}
            className={cn(
              'sidebar-item w-full',
              collapsed && 'justify-center px-0 py-2.5',
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                <span className="truncate text-xs">{tShell('collapseSidebar')}</span>
              </>
            )}
          </button>
        </div>
      </aside>

      <RadixDialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <RadixDialog.Portal>
          <RadixDialog.Overlay
            className="fixed inset-0 z-50 bg-brand-indigo/60 backdrop-blur-[2px] lg:hidden data-[state=open]:animate-fade-in"
          />

          <RadixDialog.Content
            id="mobile-nav-drawer"
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              event.preventDefault()
              closeButtonRef.current?.focus()
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              restoreMobileFocus()
            }}
            className="fixed inset-y-0 start-0 z-50 flex w-[272px] max-w-[85vw] flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl focus:outline-none lg:hidden"
          >
            <RadixDialog.Title className="sr-only">
              {tShell('mainNavigation')}
            </RadixDialog.Title>

            <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
              <Link
                href="/dashboard"
                onClick={closeMobile}
                className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <BrandMark tone="on-dark" showSubtitle />
              </Link>
              <RadixDialog.Close
                ref={closeButtonRef}
                type="button"
                aria-label={tShell('closeMenu')}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </RadixDialog.Close>
            </div>

            <OrgBanner collapsed={false} />

            <SidebarNav collapsed={false} onNavigate={closeMobile} />
          </RadixDialog.Content>
        </RadixDialog.Portal>
      </RadixDialog.Root>
    </>
  )
}
