'use client'

import { useTranslations } from 'next-intl'
import { badgeStyles } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { ListingModerationStatus } from '@/lib/types-publishing'

const STATUS_STYLES: Record<ListingModerationStatus, string> = {
  DRAFT: 'border-border bg-muted text-muted-foreground',
  PENDING_REVIEW: 'border-info/30 bg-info/10 text-info',
  APPROVED: 'border-accent/35 bg-accent/15 text-accent',
  PUBLISHED: 'border-success/30 bg-success/10 text-success font-semibold',
  REJECTED: 'border-destructive/30 bg-destructive/10 text-destructive',
  SUSPENDED: 'border-destructive/40 bg-destructive/15 text-destructive',
  ARCHIVED: 'border-border/60 bg-muted/60 text-muted-foreground',
  RESUBMISSION_REQUIRED: 'border-warning/35 bg-warning/15 text-warning font-medium',
}

const KNOWN_STATUSES = new Set<string>([
  'DRAFT',
  'PENDING_REVIEW',
  'APPROVED',
  'PUBLISHED',
  'REJECTED',
  'SUSPENDED',
  'ARCHIVED',
  'RESUBMISSION_REQUIRED',
])

export interface ListingStatusBadgeProps {
  status: ListingModerationStatus
  className?: string
  showDot?: boolean
}

export function ListingStatusBadge({
  status,
  className,
  showDot = false,
}: ListingStatusBadgeProps) {
  const t = useTranslations('publishing.statuses')
  const label = KNOWN_STATUSES.has(status) ? t(status) : status

  return (
    <span
      className={cn(
        badgeStyles({ tone: 'neutral' }),
        STATUS_STYLES[status] ?? 'border-border bg-muted text-muted-foreground',
        className,
      )}
    >
      {showDot && (
        <span
          className={cn(
            'inline-block h-1.5 w-1.5 rounded-full',
            status === 'PUBLISHED' && 'bg-success',
            status === 'PENDING_REVIEW' && 'bg-info animate-pulse',
            status === 'APPROVED' && 'bg-accent',
            status === 'REJECTED' && 'bg-destructive',
            status === 'RESUBMISSION_REQUIRED' && 'bg-warning',
            (status === 'DRAFT' || status === 'ARCHIVED') && 'bg-muted-foreground',
            status === 'SUSPENDED' && 'bg-destructive',
          )}
          aria-hidden="true"
        />
      )}
      {label}
    </span>
  )
}
