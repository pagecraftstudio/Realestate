'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { Moon, Sun } from 'lucide-react'
import type { Locale } from '@/i18n/config'
import { cn } from '@/lib/utils'
import { PublicLocaleSwitcher } from './public-locale-switcher'

interface MarketingFooterProps {
  locale: Locale
}

export function MarketingFooter({ locale }: MarketingFooterProps) {
  const t = useTranslations('marketingSite')
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const isDark = mounted && resolvedTheme === 'dark'

  return (
    <footer className="border-t border-border bg-surface text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand Col */}
          <div className="space-y-3 md:col-span-1">
            <Link
              href={`/${locale}`}
              className={cn(
                'inline-block font-bold text-foreground transition-colors hover:text-primary',
                locale === 'ar' ? 'text-xl tracking-normal' : 'text-lg tracking-[0.08em]',
              )}
            >
              {t('brandWordmark')}
            </Link>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t('footer.tagline')}
            </p>
          </div>

          {/* Platform Links */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t('footer.product')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href={`/${locale}/features`}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t('footer.features')}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/solutions`}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t('footer.solutions')}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/pricing`}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t('footer.pricing')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Ecosystem Links */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t('footer.company')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href={`/${locale}/contact`}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t('footer.contact')}
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  prefetch={false}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t('footer.signIn')}
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  prefetch={false}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t('footer.register')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Language & Theme Controls */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t('footer.legal')}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <PublicLocaleSwitcher locale={locale} />
              <button
                type="button"
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                aria-label={isDark ? t('footer.themeLight') : t('footer.themeDark')}
                title={isDark ? t('footer.themeLight') : t('footer.themeDark')}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {isDark ? (
                  <>
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('footer.themeLight')}</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('footer.themeDark')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          <p>{t('footer.copyright')}</p>
        </div>
      </div>
    </footer>
  )
}
