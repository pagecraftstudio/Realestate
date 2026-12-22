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
}

const TEMPERATURE_STYLES: Record<string, string> = {
  HOT:  'border-destructive/30 bg-destructive/10 text-destructive',
  WARM: 'border-warning/30 bg-warning/10 text-warning',
  COLD: 'border-info/30 bg-info/10 text-info',
}

const TEMPERATURE_LABEL: Record<string, string> = {
  HOT: 'Hot', WARM: 'Warm', COLD: 'Cold',
}

const STATUS_LABEL: Record<string, string> = {
  NEW: 'New', CONTACTED: 'Contacted', QUALIFIED: 'Qualified',
  UNQUALIFIED: 'Unqualified', VIEWING_SCHEDULED: 'Viewing Scheduled',
  VIEWING_COMPLETED: 'Viewing Done', NEGOTIATION: 'Negotiation',
  RESERVED: 'Reserved', WON: 'Won', LOST: 'Lost',
}

interface Props {
  value: string
  variant?: 'status' | 'temperature'
  className?: string
}

export function StatusBadge({ value, variant = 'status', className }: Props) {
  const styles =
    variant === 'temperature' ? TEMPERATURE_STYLES[value] : LEAD_STATUS_STYLES[value]
  const label =
    variant === 'temperature'
      ? (TEMPERATURE_LABEL[value] ?? value)
      : (STATUS_LABEL[value] ?? value)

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
