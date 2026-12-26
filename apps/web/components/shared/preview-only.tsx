'use client'

import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { isDemoSessionEnabled } from '@/lib/demo-mode'

/**
 * For screens that have no backend yet: usable in demo builds, natively disabled in production
 * so nobody believes something was sent, saved or published.
 */
export function PreviewOnly({ children, notice = true }: { children: React.ReactNode; notice?: boolean }) {
  const t = useTranslations('common')
  if (isDemoSessionEnabled) return <>{children}</>
  return (
    <>
      {notice && <Alert tone="warning">{t('notAvailableYet')}</Alert>}
      <fieldset disabled className="contents">{children}</fieldset>
    </>
  )
}
