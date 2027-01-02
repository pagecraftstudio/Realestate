'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import {
  Menu,
  X,
  Moon,
  Sun,
  Shield,
  ArrowUpRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { ADMIN_NAV_GROUPS } from '@/lib/admin-navigation'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { LanguageSwitcher } from '@/components/shared/language-switcher'
import { useIsMounted } from '@/components/modules/superadmin/admin-status-badges'
import { cn } from '@/lib/utils'

function AdminBrand({ collapsed }: { collapsed: boolean }) {
  const t = useTranslations('superadmin')
  return (
    <Link
      href="/admin"
      className={cn(
        'flex items-center gap-2.5 px-3 py-3 text-sidebar-foreground transition-opacity hover:opacity-90',
        collapsed && 'justify-center px-2',
      )}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-brand-champagne/30 bg-brand-champagne/10 text-brand-champagne">
        <Shield className="h-4 w-4" aria-hidden="true" />
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="truncate text-sm font-bold tracking-tight text-sidebar-accent-foreground">
            {t('brand')}
          </div>
          <div className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-champagne/80">
            {t('eyebrow')}
          </div>
        </div>
      )}
    </Link>
  )
}

export function AdminShell({ children }: { children: ReactNode }) {
  const t = useTranslations('superadmin')
  const tShell = useTranslations('shell')
  const pathname = usePathname()
  const { data: pendingReviewsCount = 0 } = useQuery({
    queryKey: ['platform-listings', 'PENDING_REVIEW'],
    queryFn: async () => (await api.get<unknown[]>('/api/v1/marketplace/platform/listings?status=PENDING_REVIEW')).data,
    select: (rows) => rows.length,
  })
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useIsMounted()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const isDark = mounted && resolvedTheme === 'dark'

  function isActive(href: string) {
    if (href === '/admin') return pathname === '/admin'
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  function renderNavLinks(onNavigate?: () => void) {
    return (
      <nav aria-label={t('eyebrow')} className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50">
                {t(group.labelKey)}
              </p>
            )}
            {group.items.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? t(item.labelKey) : undefined}
                  className={cn(
                    'sidebar-item relative',
                    active && 'sidebar-item-active',
                    collapsed && 'justify-center px-2',
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 start-0 w-[2.5px] rounded-full bg-brand-champagne"
                    />
                  )}
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && (
                    <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
                  )}
                  {!collapsed && item.badge === 'pendingReviews' && pendingReviewsCount > 0 && (
                    <span className="inline-flex min-w-[20px] items-center justify-center rounded-sm bg-brand-champagne px-1.5 py-0.5 text-[10px] font-bold text-brand-indigo tabular-nums">
                      {pendingReviewsCount}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50/70 dark:bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 flex-col border-e border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[68px]' : 'w-[244px]',
        )}
      >
        <div className="border-b border-sidebar-border">
          <AdminBrand collapsed={collapsed} />
        </div>
        {renderNavLinks()}
        <div className="border-t border-sidebar-border p-2.5">
          <Link
            href="/dashboard"
            className={cn(
              'sidebar-item text-sidebar-foreground/75',
              collapsed && 'justify-center px-2',
            )}
          >
            <ArrowUpRight className="h-4 w-4 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
            {!collapsed && <span className="truncate">{t('exitToCrm')}</span>}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className={cn(
              'sidebar-item mt-1 w-full text-sidebar-foreground/65',
              collapsed && 'justify-center px-2',
            )}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
            )}
            {!collapsed && <span>{collapsed ? 'Expand' : 'Collapse'}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 bg-brand-indigo/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-[260px] flex-col border-e border-sidebar-border bg-sidebar">
            <div className="flex items-center justify-between border-b border-sidebar-border pe-2">
              <AdminBrand collapsed={false} />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-md p-1.5 text-sidebar-foreground hover:bg-sidebar-accent"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            <div className="border-t border-sidebar-border p-2.5">
              <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="sidebar-item">
                <ArrowUpRight className="h-4 w-4 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
                <span>{t('exitToCrm')}</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-surface text-foreground hover:bg-muted lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2">
              <span className="hidden rounded-sm border border-brand-champagne bg-secondary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-secondary-foreground dark:border-accent/40 dark:bg-accent/15 dark:text-accent sm:inline-flex">
                {t('brand')}
              </span>
              <span className="truncate text-xs font-medium text-muted-foreground">
                {t('eyebrow')}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {pendingReviewsCount > 0 && (
              <Link
                href="/admin/moderation"
                className="hidden items-center gap-1.5 rounded-md border border-info/30 bg-info/10 px-2.5 py-1.5 text-xs font-medium text-info transition-colors hover:bg-info/15 sm:inline-flex"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-info" aria-hidden="true" />
                <span>{t('nav.moderation')}</span>
                <span className="font-bold tabular-nums">{pendingReviewsCount}</span>
              </Link>
            )}
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={tShell('toggleTheme')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-surface text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto outline-none">
          <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
