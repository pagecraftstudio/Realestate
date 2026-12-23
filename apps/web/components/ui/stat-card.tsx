'use client'

import { useLocale } from 'next-intl'
import { cn, formatNumber, formatPercent } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  label:      string
  value:      string | number
  sub?:       string
  icon?:      LucideIcon
  trend?:     number        // positive = green, negative = red
  trendLabel?: string
  accent?:    'default' | 'green' | 'amber' | 'red' | 'indigo'
  loading?:   boolean
}

const ACCENTS = {
  default: 'bg-muted text-muted-foreground',
  green:   'bg-success/10 text-success',
  amber:   'bg-warning/10 text-warning',
  red:     'bg-destructive/10 text-destructive',
  indigo:  'bg-accent/15 text-accent',
}

export function StatCard({
  label, value, sub, icon: Icon, trend, trendLabel, accent = 'default', loading,
}: StatCardProps) {
  const locale = useLocale()
  const displayValue = typeof value === 'number' ? formatNumber(value, locale) : value

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground tracking-wide">
          {label}
        </p>
        {Icon && (
          <div className={cn('w-7 h-7 rounded-md flex items-center justify-center shrink-0', ACCENTS[accent])}>
            <Icon size={14} aria-hidden="true" />
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-2">
          <div className="h-7 w-28 bg-muted animate-pulse rounded" />
          <div className="h-3.5 w-20 bg-muted animate-pulse rounded" />
        </div>
      ) : (
        <>
          <p className="text-2xl font-semibold text-foreground tracking-tight tabular-nums">
            {displayValue}
          </p>
          <div className="flex items-center gap-2">
            {trend !== undefined && (
              <span
                dir="ltr"
                className={cn(
                  'inline-flex items-center gap-0.5 text-xs font-medium tabular-nums',
                  trend >= 0 ? 'text-success' : 'text-destructive',
                )}
              >
                <span aria-hidden="true">{trend >= 0 ? '↑' : '↓'}</span>
                <span>{formatPercent(Math.abs(trend), locale)}</span>
              </span>
            )}
            {(sub ?? trendLabel) && (
              <span className="text-xs text-muted-foreground">{sub ?? trendLabel}</span>
            )}
          </div>
        </>
      )}
    </div>
  )
}
