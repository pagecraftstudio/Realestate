'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { ShieldAlert, ArrowLeft, Eye } from 'lucide-react'
import { getMe } from '@/lib/auth'
import { canAccessSuperadmin } from '@/lib/hooks/use-superadmin'
import { useAuthStore } from '@/stores/auth.store'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/loading'

import { isDemoSessionEnabled } from '@/lib/demo-mode'

const SIMULATE_KEY = 'malaky_superadmin_simulated'

export function SuperadminGuard({ children }: { children: React.ReactNode }) {
  const t = useTranslations('superadmin')
  const tShell = useTranslations('shell')
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const [checking, setChecking] = useState(true)
  const [simulated, setSimulated] = useState(false)

  useEffect(() => {
    try {
      setSimulated(sessionStorage.getItem(SIMULATE_KEY) === 'true')
    } catch {
      setSimulated(false)
    }
    getMe()
      .then((u) => {
        setUser(u)
        setChecking(false)
      })
      .catch(() => {
        setUser(null)
        setChecking(false)
      })
  }, [setUser])

  function enableSimulation() {
    setSimulated(true)
    try {
      sessionStorage.setItem(SIMULATE_KEY, 'true')
    } catch {
      // ignore
    }
  }

  function disableSimulation() {
    setSimulated(false)
    try {
      sessionStorage.removeItem(SIMULATE_KEY)
    } catch {
      // ignore
    }
  }

  if (checking) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Spinner size="sm" label={tShell('loadingWorkspace')} />
          <span>{tShell('loadingWorkspace')}</span>
        </div>
      </div>
    )
  }

  const authorized = canAccessSuperadmin(user?.role)

  // Role simulation only exists in demo builds.
  if (!authorized && !(simulated && isDemoSessionEnabled)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-5 rounded-xl border border-border bg-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground tabular-nums">
              {t('accessDenied.code')} · {t('brand')}
            </p>
            <h1 className="typo-section-title">{t('accessDenied.title')}</h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t('accessDenied.description')}
            </p>
          </div>
          <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            {t('accessDenied.currentRole')}:{' '}
            <span className="font-mono font-semibold text-foreground">
              {user?.role ?? 'GUEST'}
            </span>
          </p>
          <div className="flex flex-col gap-2 pt-1">
            <Button asChild>
              <Link href="/dashboard">
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                {t('accessDenied.backToWorkspace')}
              </Link>
            </Button>
            {isDemoSessionEnabled && (
            <Button type="button" variant="outline" onClick={enableSimulation}>
              <Eye className="h-4 w-4" aria-hidden="true" />
              {t('switchRoleSimulate')}
            </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      {!authorized && simulated && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warning/35 bg-warning/10 px-4 py-1.5 text-xs text-foreground">
          <span className="font-medium text-warning">{t('simulatedMode')} — {t('previewBanner')}</span>
          <button
            type="button"
            onClick={disableSimulation}
            className="font-semibold text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t('exitSimulation')}
          </button>
        </div>
      )}
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  )
}
