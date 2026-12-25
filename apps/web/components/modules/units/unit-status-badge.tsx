'use client'

import { useTranslations } from 'next-intl'
import { badgeStyles } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { UnitStatus } from '@/lib/types-20b'

const STYLES: Record<UnitStatus, string> = {
  AVAILABLE:   'border-success/30 bg-success/10 text-success',
  ON_HOLD:     'border-warning/30 bg-warning/10 text-warning',
  RESERVED:    'border-info/30 bg-info/10 text-info',
  CONTRACTED:  'border-primary/25 bg-primary/10 text-primary',
  SOLD:        'border-border bg-muted text-muted-foreground',
  RENTED:      'border-info/35 bg-info/15 text-info',
  UNAVAILABLE: 'border-destructive/30 bg-destructive/10 text-destructive',
}

const KNOWN_STATUSES = new Set<string>([
  'AVAILABLE',
  'ON_HOLD',
  'RESERVED',
  'CONTRACTED',
  'SOLD',
  'RENTED',
  'UNAVAILABLE',
])

export function UnitStatusBadge({ status, className }: { status: UnitStatus; className?: string }) {
  const t = useTranslations('units.statuses')
  const label = KNOWN_STATUSES.has(status) ? t(status) : status

  return (
    <span
      className={cn(
        badgeStyles({ tone: 'neutral' }),
        STYLES[status] ?? 'border-border bg-muted text-muted-foreground',
        className,
      )}
    >
      {label}
    </span>
  )
}
