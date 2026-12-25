'use client'

import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { badgeStyles } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ShieldCheck, Shield } from 'lucide-react'
import type {
  AdminBillingStatus,
  AdminModerationStatus,
  AdminOrgStatus,
  AdminParticipationStatus,
} from '@/lib/types-superadmin'

const MODERATION_TONES: Record<AdminModerationStatus, string> = {
  DRAFT: 'border-border bg-muted text-muted-foreground',
  PENDING_REVIEW: 'border-info/35 bg-info/10 text-info font-medium',
  RESUBMISSION_REQUIRED: 'border-warning/35 bg-warning/15 text-warning font-medium',
  APPEALED: 'border-accent/45 bg-accent/15 text-foreground dark:text-accent font-medium',
  APPROVED: 'border-success/30 bg-success/10 text-success',
  PUBLISHED: 'border-success/35 bg-success/15 text-success font-semibold',
  REJECTED: 'border-destructive/35 bg-destructive/10 text-destructive font-medium',
  SUSPENDED: 'border-destructive/45 bg-destructive/15 text-destructive font-semibold',
  ARCHIVED: 'border-border/70 bg-muted/60 text-muted-foreground',
}

export function AdminModerationBadge({ status }: { status: AdminModerationStatus }) {
  const t = useTranslations('superadmin.moderationStatuses')
  return (
    <span className={cn(badgeStyles({ tone: 'neutral' }), MODERATION_TONES[status])}>
      {t(status)}
    </span>
  )
}

const ORG_STATUS_TONES: Record<AdminOrgStatus, string> = {
  ACTIVE: 'border-success/30 bg-success/10 text-success',
  TRIAL: 'border-info/30 bg-info/10 text-info',
  SUSPENDED: 'border-destructive/30 bg-destructive/10 text-destructive',
}

export function AdminOrgStatusBadge({ status }: { status: AdminOrgStatus }) {
  const t = useTranslations('superadmin.orgStatuses')
  return (
    <span className={cn(badgeStyles({ tone: 'neutral' }), ORG_STATUS_TONES[status])}>
      {t(status)}
    </span>
  )
}

const PARTICIPATION_TONES: Record<AdminParticipationStatus, string> = {
  ACTIVE: 'border-success/30 bg-success/10 text-success',
  PAUSED: 'border-warning/35 bg-warning/15 text-warning',
  NOT_ENROLLED: 'border-border bg-muted text-muted-foreground',
  WITHDRAWN: 'border-destructive/30 bg-destructive/10 text-destructive',
}

export function AdminParticipationBadge({ status }: { status: AdminParticipationStatus }) {
  const t = useTranslations('superadmin.participationStatuses')
  return (
    <span className={cn(badgeStyles({ tone: 'neutral' }), PARTICIPATION_TONES[status])}>
      {t(status)}
    </span>
  )
}

const BILLING_TONES: Record<AdminBillingStatus, string> = {
  ACTIVE: 'border-success/30 bg-success/10 text-success',
  TRIALING: 'border-info/30 bg-info/10 text-info',
  PAST_DUE: 'border-warning/35 bg-warning/15 text-warning font-semibold',
  CANCELLED: 'border-destructive/30 bg-destructive/10 text-destructive',
}

export function AdminBillingBadge({ status }: { status: AdminBillingStatus }) {
  const t = useTranslations('superadmin.billingStatuses')
  return (
    <span className={cn(badgeStyles({ tone: 'neutral' }), BILLING_TONES[status])}>
      {t(status)}
    </span>
  )
}

export function AdminTrustBadge({ isTrusted }: { isTrusted: boolean }) {
  const t = useTranslations('superadmin.organizations.trustCard')
  return (
    <span
      className={cn(
        badgeStyles({ tone: 'neutral' }),
        isTrusted
          ? 'border-accent/45 bg-secondary text-secondary-foreground dark:border-accent/40 dark:bg-accent/15 dark:text-accent font-semibold'
          : 'border-border bg-muted text-muted-foreground',
      )}
    >
      {isTrusted ? (
        <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Shield className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{isTrusted ? t('trusted') : t('standard')}</span>
    </span>
  )
}

/**
 * Simple hydration-safe mounted hook for client components reading browser state/theme.
 */
export function useIsMounted() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])
  return mounted
}
