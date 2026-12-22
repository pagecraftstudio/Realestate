'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { getMe } from '@/lib/auth'
import { useAuthStore } from '@/stores/auth.store'
import { Spinner } from '@/components/ui/loading'
import { BrandMark } from './brand-mark'

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const tShell = useTranslations('shell')
  const setUser = useAuthStore((s) => s.setUser)
  const setLoading = useAuthStore((s) => s.setLoading)
  const loading = useAuthStore((s) => s.loading)

  useEffect(() => {
    getMe()
      .then((user) => {
        setUser(user)
        setLoading(false)
      })
      .catch(() => {
        setUser(null)
        setLoading(false)
        router.push('/login')
      })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-4"
      >
        <BrandMark tone="auto" showSubtitle />
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Spinner size="sm" label={tShell('loadingWorkspace')} />
          <span>{tShell('loadingWorkspace')}</span>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
