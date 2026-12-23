'use client'

import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { last30Days, last90Days, thisYear } from '@/lib/hooks/use-analytics'

export type DateRange = ReturnType<typeof last30Days>

const PRESETS = [
  { key: 'last30d', fn: last30Days },
  { key: 'last90d', fn: last90Days },
  { key: 'ytd',     fn: thisYear },
] as const

interface DateRangeTabsProps {
  value:    DateRange
  onChange: (v: DateRange) => void
}

export function DateRangeTabs({ value, onChange }: DateRangeTabsProps) {
  const tRanges = useTranslations('formatting.dateRanges')
  const tA11y = useTranslations('accessibility')

  return (
    <div
      role="group"
      aria-label={tA11y('changeRange')}
      className="flex items-center gap-0.5 rounded-md bg-muted p-0.5"
    >
      {PRESETS.map((p) => {
        const range = p.fn()
        const active = value.from === range.from
        return (
          <button
            key={p.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(range)}
            className={cn(
              'rounded px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {tRanges(p.key)}
          </button>
        )
      })}
    </div>
  )
}
