'use client'

import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

interface BrandMarkProps {
  collapsed?:    boolean
  tone?:         'on-dark' | 'on-light' | 'auto'
  showSubtitle?: boolean
  className?:    string
}

/**
 * Minimal architectural ABLAJ emblem + bilingual wordmark.
 * Uses only official brand tokens (Deep Indigo, Warm Ivory, Light Champagne, Muted Lavender).
 */
export function BrandMark({
  collapsed = false,
  tone = 'auto',
  showSubtitle = false,
  className,
}: BrandMarkProps) {
  const locale = useLocale()
  const t = useTranslations('shell')

  const isArabic = locale === 'ar'

  const glyphClasses =
    tone === 'on-dark'
      ? 'bg-brand-champagne/15 text-brand-champagne border-brand-champagne/25'
      : tone === 'on-light'
        ? 'bg-brand-indigo text-brand-ivory border-brand-indigo'
        : 'bg-primary text-primary-foreground border-primary'

  const titleClasses =
    tone === 'on-dark'
      ? 'text-sidebar-accent-foreground'
      : tone === 'on-light'
        ? 'text-brand-indigo'
        : 'text-foreground'

  const subtitleClasses =
    tone === 'on-dark'
      ? 'text-sidebar-foreground/75'
      : 'text-muted-foreground'

  return (
    <span className={cn('inline-flex items-center gap-2.5 min-w-0', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border',
          glyphClasses,
        )}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-[18px] w-[18px]"
        >
          <path
            d="M4 19.5V8.5L12 4L20 8.5V19.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 19.5V12.5H14.5V19.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M3 19.5H21"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </span>

      {!collapsed && (
        <span className="flex min-w-0 flex-col leading-none">
          <span
            className={cn(
              'truncate font-semibold tracking-tight',
              isArabic ? 'text-[15px] tracking-normal' : 'text-sm tracking-[0.06em]',
              titleClasses,
            )}
          >
            {isArabic ? t('brandArabic') : t('brandName')}
          </span>
          {showSubtitle && (
            <span className={cn('mt-1 truncate text-[11px] font-medium', subtitleClasses)}>
              {t('brandSubtitle')}
            </span>
          )}
        </span>
      )}
    </span>
  )
}
