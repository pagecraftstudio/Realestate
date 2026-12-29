'use client'

import { useTranslations } from 'next-intl'
import { badgeStyles } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const LEAD_STATUS_STYLES: Record<string, string> = {
  NEW:               'border-info/30 bg-info/10 text-info',
  CONTACTED:         'border-accent/35 bg-accent/15 text-foreground dark:text-accent',
  QUALIFIED:         'border-accent/40 bg-accent/20 text-foreground dark:text-accent',
  UNQUALIFIED:       'border-border bg-muted text-muted-foreground',
  VIEWING_SCHEDULED: 'border-warning/30 bg-warning/10 text-warning',
  VIEWING_COMPLETED: 'border-warning/40 bg-warning/15 text-warning',
  NEGOTIATION:       'border-secondary bg-secondary text-secondary-foreground',
  RESERVED:          'border-info/35 bg-info/15 text-info',
  WON:               'border-success/30 bg-success/10 text-success',
  LOST:              'border-destructive/30 bg-destructive/10 text-destructive',
  // Shared viewing / deal / unit statuses passed through StatusBadge in detail views
  SCHEDULED:         'border-info/30 bg-info/10 text-info',
  CONFIRMED:         'border-primary/25 bg-primary/10 text-primary',
  COMPLETED:         'border-success/30 bg-success/10 text-success',
  CANCELLED:         'border-destructive/30 bg-destructive/10 text-destructive',
  NO_SHOW:           'border-border bg-muted text-muted-foreground',
  RESCHEDULED:       'border-warning/30 bg-warning/10 text-warning',
  AVAILABLE:         'border-success/30 bg-success/10 text-success',
  ON_HOLD:           'border-warning/30 bg-warning/10 text-warning',
  CONTRACTED:        'border-primary/25 bg-primary/10 text-primary',
  SOLD:              'border-border bg-muted text-muted-foreground',
  RENTED:            'border-info/30 bg-info/10 text-info',
  UNAVAILABLE:       'border-destructive/30 bg-destructive/10 text-destructive',
  DRAFT:             'border-border bg-muted text-muted-foreground',
  PARTIALLY_PAID:    'border-warning/30 bg-warning/10 text-warning',
  ACTIVE:            'border-success/30 bg-success/10 text-success',
  SENT:              'border-info/30 bg-info/10 text-info',
  ACCEPTED:          'border-success/30 bg-success/10 text-success',
  REJECTED:          'border-destructive/30 bg-destructive/10 text-destructive',
  EXPIRED:           'border-warning/30 bg-warning/10 text-warning',
  WITHDRAWN:         'border-border bg-muted text-muted-foreground',
  CONVERTED:         'border-success/30 bg-success/10 text-success',
  PENDING:           'border-border bg-muted text-muted-foreground',
  DUE:               'border-warning/30 bg-warning/10 text-warning',
  OVERDUE:           'border-destructive/30 bg-destructive/10 text-destructive',
  PAID:              'border-success/30 bg-success/10 text-success',
  RECEIVED:          'border-border bg-muted text-muted-foreground',
  DEPOSITED:         'border-info/30 bg-info/10 text-info',
  CLEARED:           'border-success/30 bg-success/10 text-success',
  BOUNCED:           'border-destructive/30 bg-destructive/10 text-destructive',
  REPLACED:          'border-border bg-muted text-muted-foreground',
  UPCOMING:          'border-border bg-muted text-muted-foreground',
  APPROVED:          'border-info/30 bg-info/10 text-info',
  PAYABLE:           'border-warning/30 bg-warning/10 text-warning',
  SIGNED:            'border-primary/25 bg-primary/10 text-primary',
  IN_PROGRESS:       'border-info/30 bg-info/10 text-info',
  INACTIVE:          'border-border bg-muted text-muted-foreground',
  INVITED:           'border-warning/30 bg-warning/10 text-warning',
}

const TEMPERATURE_STYLES: Record<string, string> = {
  HOT:  'border-destructive/30 bg-destructive/10 text-destructive',
  WARM: 'border-warning/30 bg-warning/10 text-warning',
  COLD: 'border-info/30 bg-info/10 text-info',
}

const TEMPERATURE_KEYS = new Set(['HOT', 'WARM', 'COLD'])

const STATUS_KEY_MAP: Record<string, string> = {
  NEW:               'leads.statuses.NEW',
  CONTACTED:         'leads.statuses.CONTACTED',
  QUALIFIED:         'leads.statuses.QUALIFIED',
  UNQUALIFIED:       'leads.statuses.UNQUALIFIED',
  VIEWING_SCHEDULED: 'leads.statuses.VIEWING_SCHEDULED',
  VIEWING_COMPLETED: 'leads.statuses.VIEWING_COMPLETED',
  NEGOTIATION:       'leads.statuses.NEGOTIATION',
  RESERVED:          'leads.statuses.RESERVED',
  WON:               'leads.statuses.WON',
  LOST:              'leads.statuses.LOST',
  SCHEDULED:         'viewings.statuses.SCHEDULED',
  CONFIRMED:         'viewings.statuses.CONFIRMED',
  COMPLETED:         'viewings.statuses.COMPLETED',
  CANCELLED:         'viewings.statuses.CANCELLED',
  NO_SHOW:           'viewings.statuses.NO_SHOW',
  RESCHEDULED:       'viewings.statuses.RESCHEDULED',
  AVAILABLE:         'units.statuses.AVAILABLE',
  ON_HOLD:           'units.statuses.ON_HOLD',
  CONTRACTED:        'units.statuses.CONTRACTED',
  SOLD:              'units.statuses.SOLD',
  RENTED:            'units.statuses.RENTED',
  UNAVAILABLE:       'units.statuses.UNAVAILABLE',
  DRAFT:             'deals.statuses.DRAFT',
  PARTIALLY_PAID:    'deals.statuses.PARTIALLY_PAID',
  ACTIVE:            'deals.statuses.ACTIVE',
  SENT:              'offers.statuses.SENT',
  ACCEPTED:          'offers.statuses.ACCEPTED',
  REJECTED:          'offers.statuses.REJECTED',
  EXPIRED:           'offers.statuses.EXPIRED',
  WITHDRAWN:         'offers.statuses.WITHDRAWN',
  CONVERTED:         'reservations.statuses.CONVERTED',
  PENDING:           'commissions.statuses.PENDING',
  UPCOMING:          'installments.statuses.UPCOMING',
  PAYABLE:           'commissions.statuses.PAYABLE',
  DUE:               'installments.statuses.DUE',
  OVERDUE:           'installments.statuses.OVERDUE',
  PAID:              'installments.statuses.PAID',
  APPROVED:          'commissions.statuses.APPROVED',
  SIGNED:            'contracts.statuses.SIGNED',
  IN_PROGRESS:       'tasks.statuses.IN_PROGRESS',
  RECEIVED:          'cheques.statuses.RECEIVED',
  DEPOSITED:         'cheques.statuses.DEPOSITED',
  CLEARED:           'cheques.statuses.CLEARED',
  BOUNCED:           'cheques.statuses.BOUNCED',
  REPLACED:          'cheques.statuses.REPLACED',
  INACTIVE:          'team.statuses.INACTIVE',
  INVITED:           'team.statuses.INVITED',
}

interface Props {
  value:     string
  variant?:  'status' | 'temperature'
  className?: string
}

export function StatusBadge({ value, variant = 'status', className }: Props) {
  const t = useTranslations()

  const styles =
    variant === 'temperature' ? TEMPERATURE_STYLES[value] : LEAD_STATUS_STYLES[value]

  let label: string
  if (variant === 'temperature') {
    label = TEMPERATURE_KEYS.has(value) ? t(`leads.temperatures.${value}`) : value
  } else {
    const key = STATUS_KEY_MAP[value]
    label = key ? t(key) : value.replace(/_/g, ' ')
  }

  return (
    <span
      className={cn(
        badgeStyles({ tone: 'neutral' }),
        styles,
        className,
      )}
    >
      {label}
    </span>
  )
}
