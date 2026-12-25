'use client'

import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

interface BrandMarkProps {
  collapsed?:    boolean
  tone?:         'on-dark' | 'on-light' | 'auto'
  showSubtitle?: boolean
  className?:    string
}

// Approved ABLAJ assets (public/brand). Do not edit their geometry or colors.
// "light" = indigo ink for light surfaces, "dark" = ivory ink for dark surfaces.
const LOGO = { onLight: '/brand/ablaj-logo-light.svg', onDark: '/brand/ablaj-logo-dark.svg' }
const ICON = { onLight: '/brand/ablaj-app-icon-original.svg', onDark: '/brand/ablaj-app-icon-light.svg' }

/**
 * ABLAJ logo. The bilingual lockup is the same artwork in Arabic and English and is never mirrored.
 * `collapsed` shows the app icon instead of the lockup.
 */
export function BrandMark({
  collapsed = false,
  tone = 'auto',
  showSubtitle = false,
  className,
}: BrandMarkProps) {
  const locale = useLocale()
  const t = useTranslations('shell')
  const alt = locale === 'ar' ? t('brandArabic') : t('brandName')

  const src = collapsed ? ICON : LOGO
  const size = collapsed ? { width: 32, height: 32 } : { width: 110, height: 32 }
  const imgClass = collapsed ? 'h-8 w-8' : 'h-8 w-auto max-w-full'
  const image = (url: string, extra?: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} {...size} className={cn(imgClass, extra)} />
  )

  return (
    <span className={cn('inline-flex min-w-0 flex-col items-start gap-1 leading-none', className)}>
      {tone === 'auto' ? (
        <>
          {image(src.onLight, 'dark:hidden')}
          {image(src.onDark, 'hidden dark:block')}
        </>
      ) : (
        image(tone === 'on-dark' ? src.onDark : src.onLight)
      )}
      {showSubtitle && !collapsed && (
        <span
          className={cn(
            'truncate text-[11px] font-medium',
            tone === 'on-dark' ? 'text-sidebar-foreground/75' : 'text-muted-foreground',
          )}
        >
          {t('brandSubtitle')}
        </span>
      )}
    </span>
  )
}
