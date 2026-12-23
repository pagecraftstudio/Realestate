import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { BrandMark } from '@/components/shared/brand-mark'
import { Button } from '@/components/ui/button'

export default async function NotFound() {
  const t = await getTranslations('shell')

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-16 text-center">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-border bg-surface p-8 shadow-sm">
        <div className="flex justify-center">
          <BrandMark tone="auto" showSubtitle />
        </div>

        <div className="space-y-2">
          <p className="typo-numeric text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            404
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {t('notFoundTitle')}
          </h1>
          <p className="typo-body-secondary">{t('notFoundDescription')}</p>
        </div>

        <Button asChild className="w-full sm:w-auto">
          <Link href="/dashboard">{t('backToDashboard')}</Link>
        </Button>
      </div>
    </main>
  )
}
