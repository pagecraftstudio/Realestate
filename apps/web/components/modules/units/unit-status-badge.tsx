'use client'

import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import type { UnitStatus } from '@/lib/types-20b'

const STYLES: Record<UnitStatus, string> = {
  AVAILABLE:   'bg-success/10 text-success',
  ON_HOLD:     'bg-warning/10 text-warning',
  RESERVED:    'bg-info/10 text-info',
  CONTRACTED:  'bg-primary/10 text-primary',
  SOLD:        'bg-muted text-muted-foreground',
  RENTED:      'bg-info/15 text-info',
  UNAVAILABLE: 'bg-destructive/10 text-destructive',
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
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        STYLES[status] ?? 'bg-muted text-muted-foreground',
        className,
      )}
    >
      {label}
    </span>
  )
}
