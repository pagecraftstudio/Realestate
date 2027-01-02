'use client'

import { PreviewOnly } from '@/components/shared/preview-only'
import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import {
  CheckCircle2,
  AlertCircle,
  Eye,
  Send,
  UploadCloud,
  XCircle,
  ShieldAlert,
  ArrowUpRight,
  Info,
} from 'lucide-react'
import { ListingStatusBadge } from '@/components/modules/marketplace/listing-status-badge'
import { PublicUnitPreviewDialog } from '@/components/modules/marketplace/public-unit-preview-dialog'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { useUnitListingPublishing } from '@/lib/hooks/use-marketplace-publishing'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Unit } from '@/lib/types-20b'

function UnitPublishingPanelScreen({ unit }: { unit: Partial<Unit> }) {
  const t = useTranslations('publishing')
  const tCommon = useTranslations('common')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [unpublishConfirmOpen, setUnpublishConfirmOpen] = useState(false)

  const {
    listing,
    status,
    readiness,
    isSubmitting,
    isUnpublishing,
    submitForReview,
    unpublishListing,
    isTrustedOrg,
    isOrgActive,
    problem,
  } = useUnitListingPublishing(unit)

  const feedback = listing?.moderationFeedback

  return (
    <div className="space-y-5 rounded-lg border border-border bg-card p-6">
      {/* ─── Header: Status & Org Notice ─────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              {t('marketplaceTab')}
            </h2>
            <ListingStatusBadge status={status} showDot />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {t(`statusDescriptions.${status}`)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
            className="gap-1.5 text-xs"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {t('openPreview')}
          </Button>
        </div>
      </div>

      {problem !== null && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {problem || tCommon('error')}
        </p>
      )}

      {/* Org Participation Warning if not active */}
      {!isOrgActive && (
        <div className="flex items-start gap-3 rounded-md border border-warning/35 bg-warning/10 p-3.5 text-xs text-foreground">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-warning">
              Marketplace Participation Inactive
            </p>
            <p className="text-muted-foreground">
              Your organization must have active marketplace participation before units can be seen publicly by buyers.
            </p>
            <Link
              href="/settings?tab=marketplace"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Configure in Settings <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      )}

      {/* Moderation Feedback Alert if rejected or changes requested */}
      {(status === 'RESUBMISSION_REQUIRED' ||
        status === 'REJECTED' ||
        status === 'SUSPENDED') &&
        feedback && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 space-y-2">
            <div className="flex items-center gap-2 text-destructive font-semibold text-xs">
              <ShieldAlert className="h-4 w-4" />
              <span>{t('feedbackTitle')}</span>
              {feedback.moderatedBy && (
                <span className="text-muted-foreground font-normal">
                  — by {feedback.moderatedBy}
                </span>
              )}
            </div>
            {feedback.notes && (
              <p className="text-xs text-foreground/90 leading-relaxed">
                {feedback.notes}
              </p>
            )}
            {feedback.requestedChanges && feedback.requestedChanges.length > 0 && (
              <div className="mt-2 space-y-1">
                <span className="text-xs font-medium text-foreground">
                  {t('changesRequested')}:
                </span>
                <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5">
                  {feedback.requestedChanges.map((change, idx) => (
                    <li key={idx}>{change}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

      {/* ─── Readiness Checklist ─────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground">{t('readinessTitle')}</span>
          <span className="font-semibold text-muted-foreground tabular-nums">
            {readiness.percentage}%
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              'h-full transition-all duration-300',
              readiness.isReady ? 'bg-success' : 'bg-primary',
            )}
            style={{ width: `${readiness.percentage}%` }}
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
          {readiness.items.map((item) => (
            <div
              key={item.id}
              className={cn(
                'flex items-center gap-2.5 rounded-md border p-2.5 text-xs transition-colors',
                item.isMet
                  ? 'border-border bg-card text-foreground'
                  : 'border-warning/30 bg-warning/5 text-muted-foreground',
              )}
            >
              {item.isMet ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              )}
              <div className="truncate">
                <p className={cn('truncate', item.isMet ? 'text-foreground' : 'font-medium text-warning')}>
                  {item.id === 'status_available' && t('checkEligible')}
                  {item.id === 'price_defined' && t('checkPrice')}
                  {item.id === 'unit_type' && t('checkTitle')}
                  {item.id === 'area_dimensions' && t('checkLocation')}
                  {item.id === 'rooms_specified' && t('checkTitle')}
                  {item.id === 'media_uploaded' && t('checkMedia')}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Action Controls ─────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5" />
          <span>
            {isTrustedOrg
              ? 'Trusted Developer: Listings publish directly to the marketplace.'
              : 'Standard Review: Submissions are verified by MALAKY Studio before publication.'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status === 'DRAFT' && (
            <Button
              type="button"
              disabled={!readiness.isReady || isSubmitting}
              loading={isSubmitting}
              onClick={() => submitForReview()}
              className="gap-2"
            >
              {isTrustedOrg ? (
                <>
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  {t('publishDirectly')}
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {t('submitForReview')}
                </>
              )}
            </Button>
          )}

          {status === 'RESUBMISSION_REQUIRED' && (
            <Button
              type="button"
              disabled={!readiness.isReady || isSubmitting}
              loading={isSubmitting}
              onClick={() => submitForReview()}
              className="gap-2"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {t('resubmit')}
            </Button>
          )}

          {status === 'PUBLISHED' && (
            <Button
              type="button"
              variant="outline"
              disabled={isUnpublishing}
              loading={isUnpublishing}
              onClick={() => setUnpublishConfirmOpen(true)}
              className="gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              {t('unpublish')}
            </Button>
          )}

          {status === 'PENDING_REVIEW' && (
            <span className="inline-flex items-center gap-1.5 text-xs text-info font-medium">
              <span className="h-2 w-2 rounded-full bg-info animate-pulse" />
              Under moderation review
            </span>
          )}
        </div>
      </div>

      {/* Preview Dialog */}
      <PublicUnitPreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        unit={unit}
        coverImageUrl={listing?.coverImageUrl}
      />

      {/* Unpublish Confirmation Dialog */}
      <ConfirmDialog
        open={unpublishConfirmOpen}
        onOpenChange={setUnpublishConfirmOpen}
        title={t('unpublishConfirmTitle')}
        description={t('unpublishConfirmDesc')}
        confirmLabel={t('unpublish')}
        cancelLabel={tCommon('cancel')}
        danger={true}
        onConfirm={async () => {
          await unpublishListing()
          setUnpublishConfirmOpen(false)
        }}
      />
    </div>
  )
}

export function UnitPublishingPanel(props: { unit: Partial<Unit> }) {
  return (
    <PreviewOnly>
      <UnitPublishingPanelScreen {...props} />
    </PreviewOnly>
  )
}
