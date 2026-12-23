'use client'

import { useLocale, useTranslations } from 'next-intl'
import { cn, formatNumber } from '@/lib/utils'

interface Props { score: number; className?: string }

export function ScoreBadge({ score, className }: Props) {
  const locale = useLocale()
  const tA11y = useTranslations('accessibility')

  const color =
    score >= 60 ? 'text-destructive bg-destructive/10 border-destructive/30' :
    score >= 30 ? 'text-warning bg-warning/10 border-warning/30' :
                  'text-info bg-info/10 border-info/30'

  const formatted = formatNumber(score, locale)
  const label = tA11y('badgeScore', { score: formatted })

  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        'inline-flex items-center justify-center rounded-full border px-2 py-0.5 text-xs font-bold tabular-nums',
        color,
        className,
      )}
    >
      {formatted}
    </span>
  )
}
