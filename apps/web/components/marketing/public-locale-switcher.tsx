'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Globe } from 'lucide-react'
import type { Locale } from '@/i18n/config'
import { cn } from '@/lib/utils'

interface PublicLocaleSwitcherProps {
  locale:     Locale
  className?: string
  subtle?:    boolean
}

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

/**
 * URL-prefix locale switcher for public SEO routes (/en/... <-> /ar/...).
 * Also syncs the `locale` cookie so stepping into /login or /dashboard preserves preference.
 */
export function PublicLocaleSwitcher({ locale, className, subtle = false }: PublicLocaleSwitcherProps) {
  const pathname = usePathname()
  const t = useTranslations('marketingSite.nav')

  const nextLocale: Locale = locale === 'ar' ? 'en' : 'ar'
  const nextLabel = nextLocale === 'ar' ? t('switchToArabic') : t('switchToEnglish')
  const stripped = pathname.replace(/^\/(en|ar)(?=\/|$)/, '')
  const nextHref = `/${nextLocale}${stripped}`

  function syncCookie() {
    document.cookie = `locale=${nextLocale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`
  }

  return (
    <Link
      href={nextHref}
      onClick={syncCookie}
      hrefLang={nextLocale}
      aria-label={`${t('switchLanguageLabel')}: ${nextLabel}`}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        subtle
          ? 'text-muted-foreground hover:bg-muted hover:text-foreground'
          : 'border border-border bg-surface text-foreground hover:bg-muted',
        className,
      )}
    >
      <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{nextLabel}</span>
    </Link>
  )
}
