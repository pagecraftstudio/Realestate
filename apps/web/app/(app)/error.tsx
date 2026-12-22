'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

interface AppErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function AppError({ reset }: AppErrorProps) {
  const t = useTranslations('shell')
  const tCommon = useTranslations('common')

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 py-16">
      <Alert tone="destructive" title={t('errorTitle')}>
        <p>{t('errorDescription')}</p>
      </Alert>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => reset()}>
          {tCommon('retry')}
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">{t('backToDashboard')}</Link>
        </Button>
      </div>
    </div>
  )
}
