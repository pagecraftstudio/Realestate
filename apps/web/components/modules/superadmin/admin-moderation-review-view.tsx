'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Ban,
  ShieldCheck,
  History,
} from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { Checkbox } from '@/components/ui/checkbox'
import {
  AdminModerationBadge,
  AdminTrustBadge,
} from '@/components/modules/superadmin/admin-status-badges'
import { ReasonConfirmDialog } from '@/components/modules/superadmin/reason-confirm-dialog'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { formatMoney } from '@/lib/currency'
import type { AdminModerationStatus } from '@/lib/types-superadmin'

type DecisionModal = 'approve' | 'changes' | 'reject' | 'suspend' | null

export function AdminModerationReviewView({ listingId }: { listingId: string }) {
  const t = useTranslations('superadmin')
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const { formatArea, formatDate, formatNumber } = useFormatters()
  const { listings, organizations, settings, decideListing, isMutating } = useSuperadminState()

  const [modal, setModal] = useState<DecisionModal>(null)
  const [savedBanner, setSavedBanner] = useState(false)
  const [checks, setChecks] = useState<Record<string, boolean>>({
    mediaQuality: true,
    accurateCopy: true,
    explicitPricing: true,
    locationValid: true,
    noProhibited: true,
  })

  const listing = listings.find((l) => l.id === listingId)
  if (!listing) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={t('moderation.reviewTitle')}
          breadcrumbs={[
            { label: t('moderation.title'), href: '/admin/moderation' },
            { label: listingId },
          ]}
        />
        <Alert tone="warning">{t('common.noResults')}</Alert>
      </div>
    )
  }

  const org = organizations.find((o) => o.id === listing.organizationId)
  const pricePerSqm = listing.areaSqm > 0 ? Math.round(listing.price / listing.areaSqm) : 0

  async function applyDecision(decision: AdminModerationStatus, reason: string) {
    if (!listing) return
    await decideListing({ listingId: listing.id, decision, reason })
    setSavedBanner(true)
    setTimeout(() => setSavedBanner(false), 4000)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${listing.unitNumber} · ${listing.projectName}`}
        description={locale === 'ar' ? listing.titleAr : listing.titleEn}
        meta={<AdminModerationBadge status={listing.status} />}
        breadcrumbs={[
          { label: t('nav.overview'), href: '/admin' },
          { label: t('moderation.title'), href: '/admin/moderation' },
          { label: listing.unitNumber },
        ]}
      />

      {savedBanner && (
        <Alert tone="success">{t('moderation.decisionSaved')}</Alert>
      )}

      {/* Split Review Layout */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Left/Main 2 Columns: Gallery + Bilingual Copy + Pricing Check */}
        <div className="space-y-5 xl:col-span-2">
          {/* Media Gallery */}
          <section className="rounded-lg border border-border bg-card p-5 space-y-3">
            <h2 className="typo-card-title">{t('moderation.gallery')}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {listing.images.map((src, idx) => (
                <div
                  key={src}
                  className="aspect-[16/10] overflow-hidden rounded-md border border-border bg-muted"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${listing.unitNumber} photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Raw Bilingual Copy */}
          <section className="rounded-lg border border-border bg-card p-5 space-y-4">
            <h2 className="typo-card-title">{t('moderation.rawCopy')}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div dir="ltr" className="space-y-1.5 rounded-md border border-border bg-muted/25 p-3.5 text-start">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t('moderation.englishCopy')}
                </p>
                <p className="text-sm font-semibold text-foreground">{listing.titleEn}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{listing.descriptionEn}</p>
              </div>
              <div dir="rtl" className="space-y-1.5 rounded-md border border-border bg-muted/25 p-3.5 text-start">
                <p className="text-[11px] font-semibold tracking-wide text-muted-foreground">
                  {t('moderation.arabicCopy')}
                </p>
                <p className="text-sm font-semibold text-foreground">{listing.titleAr}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{listing.descriptionAr}</p>
              </div>
            </div>
          </section>

          {/* Pricing & Currency Verification */}
          <section className="rounded-lg border border-border bg-card p-5 space-y-3">
            <h2 className="typo-card-title">{t('moderation.pricingCheck')}</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-muted-foreground">{t('moderation.cols.price')}</p>
                <p className="mt-1 text-base font-bold text-foreground tabular-nums">
                  {formatMoney(listing.price, listing.currency, { locale })}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t('moderation.pricePerSqm')}</p>
                <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                  {formatMoney(pricePerSqm, listing.currency, { locale })}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t('moderation.cols.type')}</p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {listing.propertyType} · {formatArea(listing.areaSqm)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t('moderation.currencyExplicit')}</p>
                <p className="mt-1 inline-flex items-center gap-1 font-semibold text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span dir="ltr">{listing.currency}</span>
                </p>
              </div>
            </div>
          </section>

          {/* Previous Decisions */}
          <section className="rounded-lg border border-border bg-card p-5 space-y-3">
            <h2 className="typo-card-title flex items-center gap-2">
              <History className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              {t('moderation.previousDecisions')}
            </h2>
            {listing.decisions.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t('moderation.noDecisions')}</p>
            ) : (
              <div className="divide-y divide-border">
                {listing.decisions.map((dec) => (
                  <div key={dec.id} className="space-y-1 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AdminModerationBadge status={dec.decision} />
                        <span className="font-medium text-foreground">{dec.actorName}</span>
                      </div>
                      <span className="text-muted-foreground tabular-nums">
                        {formatDate(dec.decidedAt)}
                      </span>
                    </div>
                    <p className="text-muted-foreground">{dec.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Side Panel: Org Trust & History + Checklist + Action Bar */}
        <div className="space-y-5">
          {/* Org Trust & History Card */}
          <section className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="typo-card-title flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                {t('moderation.orgHistory')}
              </h2>
            </div>
            <div className="space-y-2">
              <Link
                href={`/admin/organizations/${listing.organizationId}`}
                className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
              >
                {listing.organizationName}
              </Link>
              <div>
                <AdminTrustBadge isTrusted={listing.organizationTrusted} />
              </div>
            </div>
            {org && (
              <dl className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-center text-xs">
                <div className="rounded-md bg-muted/40 p-2">
                  <dt className="text-muted-foreground">{t('moderation.totalApproved')}</dt>
                  <dd className="mt-0.5 text-sm font-bold text-success tabular-nums">
                    {formatNumber(org.approvedCount)}
                  </dd>
                </div>
                <div className="rounded-md bg-muted/40 p-2">
                  <dt className="text-muted-foreground">{t('moderation.totalRejected')}</dt>
                  <dd className="mt-0.5 text-sm font-bold text-destructive tabular-nums">
                    {formatNumber(org.rejectedCount)}
                  </dd>
                </div>
                <div className="rounded-md bg-muted/40 p-2">
                  <dt className="text-muted-foreground">{t('moderation.activeStrikes')}</dt>
                  <dd className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                    {formatNumber(org.policyStrikes)}
                  </dd>
                </div>
              </dl>
            )}
          </section>

          {/* Moderation Checklist */}
          <section className="rounded-lg border border-border bg-card p-5 space-y-3">
            <h2 className="typo-card-title">{t('moderation.checklistTitle')}</h2>
            <div className="space-y-2.5">
              {settings.checklistItems.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-2.5 text-xs text-foreground"
                >
                  <Checkbox
                    checked={checks[item.id] ?? false}
                    onChange={(e) =>
                      setChecks((prev) => ({ ...prev, [item.id]: e.target.checked }))
                    }
                  />
                  <span className="leading-relaxed">
                    {locale === 'ar' ? item.labelAr : item.labelEn}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Decision Action Bar */}
          <section className="rounded-lg border border-border bg-card p-5 space-y-2.5">
            <Button
              type="button"
              className="w-full justify-start"
              onClick={() => setModal('approve')}
              disabled={isMutating}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {t('moderation.actions.approve')}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-start"
              onClick={() => setModal('changes')}
              disabled={isMutating}
            >
              <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
              {t('moderation.actions.requestChanges')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="w-full justify-start"
              onClick={() => setModal('reject')}
              disabled={isMutating}
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              {t('moderation.actions.reject')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setModal('suspend')}
              disabled={isMutating}
            >
              <Ban className="h-4 w-4" aria-hidden="true" />
              {t('moderation.actions.suspend')}
            </Button>
          </section>
        </div>
      </div>

      {/* Mandatory-Reason Dialogs */}
      <ReasonConfirmDialog
        open={modal === 'approve'}
        onOpenChange={(o) => !o && setModal(null)}
        title={t('moderation.actions.approveConfirmTitle')}
        description={t('moderation.actions.approveConfirmDesc')}
        confirmLabel={t('moderation.actions.approve')}
        loading={isMutating}
        onConfirm={(reason) => applyDecision('PUBLISHED', reason)}
      />
      <ReasonConfirmDialog
        open={modal === 'changes'}
        onOpenChange={(o) => !o && setModal(null)}
        title={t('moderation.actions.changesConfirmTitle')}
        description={t('moderation.actions.changesConfirmDesc')}
        confirmLabel={t('moderation.actions.requestChanges')}
        loading={isMutating}
        onConfirm={(reason) => applyDecision('RESUBMISSION_REQUIRED', reason)}
      />
      <ReasonConfirmDialog
        open={modal === 'reject'}
        onOpenChange={(o) => !o && setModal(null)}
        title={t('moderation.actions.rejectConfirmTitle')}
        description={t('moderation.actions.rejectConfirmDesc')}
        confirmLabel={t('moderation.actions.reject')}
        destructive
        loading={isMutating}
        onConfirm={(reason) => applyDecision('REJECTED', reason)}
      />
      <ReasonConfirmDialog
        open={modal === 'suspend'}
        onOpenChange={(o) => !o && setModal(null)}
        title={t('moderation.actions.suspendConfirmTitle')}
        description={t('moderation.actions.suspendConfirmDesc')}
        confirmLabel={t('moderation.actions.suspend')}
        destructive
        loading={isMutating}
        onConfirm={(reason) => applyDecision('SUSPENDED', reason)}
      />
    </div>
  )
}
