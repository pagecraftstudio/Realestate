'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { Menu, Moon, Sun, LogOut, Settings, ChevronDown } from 'lucide-react'
import { useAuthStore } from '@/stores/auth.store'
import { logout, type AuthUser } from '@/lib/auth'
import { can } from '@/lib/rbac'
import { formatBreadcrumbSegment } from '@/lib/navigation'
import { initials } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Breadcrumbs } from './page-header'
import { LanguageSwitcher } from './language-switcher'
import { useShell } from './shell-provider'

interface AuthUserWithOrg extends AuthUser {
  organization?: {
    id:   string
    name: string
    slug: string
    plan?: string
  }
}

export function Topbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const { openMobile, mobileOpen, mobileTriggerRef } = useShell()

  const user = useAuthStore((s) => s.user) as AuthUserWithOrg | null
  const setUser = useAuthStore((s) => s.setUser)

  const tNav = useTranslations('nav')
  const tShell = useTranslations('shell')
  const tRoles = useTranslations('team.roles')

  useEffect(() => {
    setMounted(true)
  }, [])

  const segments = pathname.split('/').filter(Boolean)
  const breadcrumbs = segments.map((seg, i) => ({
    label: formatBreadcrumbSegment(seg, tNav, tShell),
    href: '/' + segments.slice(0, i + 1).join('/'),
  }))

  const fullName = user?.profile?.firstName
    ? `${user.profile.firstName} ${user.profile.lastName ?? ''}`.trim()
    : user?.email ?? ''

  const roleLabel = user?.role
    ? (() => {
        try {
          return tRoles(user.role)
        } catch {
          return user.role.replace(/_/g, ' ')
        }
      })()
    : ''

  const canAccessSettings = can(user?.role, 'settings', 'read', user?.permissions)

  async function handleLogout() {
    await logout()
    setUser(null)
    router.push('/login')
  }

  const isDark = mounted && resolvedTheme === 'dark'

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          ref={mobileTriggerRef}
          type="button"
          onClick={openMobile}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={tShell('openMenu')}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <Breadcrumbs
          items={breadcrumbs}
          ariaLabel={tShell('breadcrumbLabel')}
          className="min-w-0"
        />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <LanguageSwitcher />

        <button
          type="button"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          aria-label={isDark ? tShell('switchToLight') : tShell('switchToDark')}
          title={isDark ? tShell('switchToLight') : tShell('switchToDark')}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {isDark ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={tShell('accountMenu')}
              className="ms-1 inline-flex h-9 shrink-0 items-center gap-2.5 rounded-md border border-border bg-surface px-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:pe-2.5 sm:ps-1.5"
            >
              {user?.profile?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.profile.avatarUrl}
                  alt={fullName}
                  className="h-6 w-6 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                  {user?.profile
                    ? initials(user.profile.firstName, user.profile.lastName)
                    : user?.email?.[0]?.toUpperCase() ?? '?'}
                </span>
              )}

              <span className="hidden min-w-0 flex-col items-start text-start leading-none md:flex">
                <span className="max-w-[140px] truncate text-xs font-medium text-foreground">
                  {fullName}
                </span>
                {roleLabel && (
                  <span className="mt-0.5 max-w-[140px] truncate text-[11px] text-muted-foreground">
                    {roleLabel}
                  </span>
                )}
              </span>

              <ChevronDown
                className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground md:block"
                aria-hidden="true"
              />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="space-y-1 py-2">
              <p className="text-[11px] font-normal text-muted-foreground">
                {tShell('signedInAs')}
              </p>
              <p className="truncate text-sm font-semibold text-foreground">{fullName}</p>
              {user?.email && (
                <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
              )}
              {(roleLabel || user?.organization?.name) && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1 text-[11px] font-medium text-muted-foreground">
                  {roleLabel && <span>{roleLabel}</span>}
                  {roleLabel && user?.organization?.name && <span aria-hidden="true">·</span>}
                  {user?.organization?.name && (
                    <span className="truncate">{user.organization.name}</span>
                  )}
                </div>
              )}
            </DropdownMenuLabel>

            {canAccessSettings && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <Settings className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span>{tShell('settingsLink')}</span>
                  </Link>
                </DropdownMenuItem>
              </>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => void handleLogout()}>
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tShell('signOut')}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
