'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { Globe } from 'lucide-react'
import { getLocaleDirection } from '@/i18n/config'
import { cn } from '@/lib/utils'

interface LanguageSwitcherProps {
  tone?:      'default' | 'subtle'
  className?: string
}

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

/**
 * Switches between English (LTR) and Arabic (RTL) using the existing next-intl
 * `locale` cookie architecture. Preserves the active route, query string, and session.
 */
export function LanguageSwitcher({ tone = 'default', className }: LanguageSwitcherProps) {
  const locale = useLocale()
  const router = useRouter()
  const t = useTranslations('shell')
  const [isPending, startTransition] = useTransition()

  const nextLocale = locale === 'ar' ? 'en' : 'ar'
  const nextLabel = nextLocale === 'ar' ? t('arabic') : t('english')

  function handleSwitch() {
    document.cookie = `locale=${nextLocale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`
    document.documentElement.lang = nextLocale
    document.documentElement.dir = getLocaleDirection(nextLocale)
    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={handleSwitch}
      disabled={isPending}
      aria-label={`${t('switchLanguage')}: ${nextLabel}`}
      title={`${t('switchLanguage')}: ${nextLabel}`}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'disabled:opacity-60',
        tone === 'default'
          ? 'border border-border bg-surface text-foreground hover:bg-muted'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        className,
      )}
    >
      <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{nextLabel}</span>
    </button>
  )
}
