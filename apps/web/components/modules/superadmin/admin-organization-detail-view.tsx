'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { ShieldCheck, ShieldOff, Info } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import {
  AdminBillingBadge,
  AdminModerationBadge,
  AdminOrgStatusBadge,
  AdminParticipationBadge,
  AdminTrustBadge,
} from '@/components/modules/superadmin/admin-status-badges'
import { ReasonConfirmDialog } from '@/components/modules/superadmin/reason-confirm-dialog'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { formatMoney } from '@/lib/currency'
import { cn } from '@/lib/utils'

type OrgTab = 'overview' | 'marketplaceTrust' | 'listings' | 'subscription' | 'audit'

export function AdminOrganizationDetailView({ id }: { id: string }) {
  const t = useTranslations('superadmin')
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const { formatDate, formatNumber } = useFormatters()
  const { organizations, listings, auditLogs, updateOrgTrust, isMutating } = useSuperadminState()

  const [tab, setTab] = useState<OrgTab>('overview')
  const [trustDialog, setTrustDialog] = useState<'grant' | 'revoke' | null>(null)

  const org = organizations.find((o) => o.id === id)
  if (!org) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={t('organizations.detailTitle')}
          breadcrumbs={[
            { label: t('organizations.title'), href: '/admin/organizations' },
            { label: id },
          ]}
        />
        <Alert tone="warning">{t('common.noResults')}</Alert>
      </div>
    )
  }

  const orgListings = listings.filter((l) => l.organizationId === org.id)
  const orgAudit = auditLogs.filter((a) => a.organizationId === org.id)

  const tabs: { key: OrgTab; label: string }[] = [
    { key: 'overview', label: t('organizations.tabs.overview') },
    { key: 'marketplaceTrust', label: t('organizations.tabs.marketplaceTrust') },
    { key: 'listings', label: t('organizations.tabs.listings') },
    { key: 'subscription', label: t('organizations.tabs.subscription') },
    { key: 'audit', label: t('organizations.tabs.audit') },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={org.name}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <AdminOrgStatusBadge status={org.status} />
            <AdminTrustBadge isTrusted={org.isTrusted} />
          </div>
        }
        breadcrumbs={[
          { label: t('nav.overview'), href: '/admin' },
          { label: t('organizations.title'), href: '/admin/organizations' },
          { label: org.name },
        ]}
      />

      <div role="tablist" className="flex flex-wrap gap-1 border-b border-border">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={cn(
              'border-b-2 px-4 py-2.5 text-xs font-medium transition-colors',
              tab === item.key
                ? 'border-primary text-foreground font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-5 space-y-3">
            <h2 className="typo-card-title">{t('organizations.tabs.overview')}</h2>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">{t('organizations.profile.slug')}</dt>
                <dd dir="ltr" className="mt-0.5 font-mono text-foreground">{org.slug}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('organizations.profile.owner')}</dt>
                <dd className="mt-0.5 font-medium text-foreground">{org.ownerName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('organizations.profile.email')}</dt>
                <dd dir="ltr" className="mt-0.5 text-foreground">{org.publicEmail}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('organizations.profile.phone')}</dt>
                <dd dir="ltr" className="mt-0.5 text-foreground tabular-nums">{org.publicPhone}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">{t('organizations.profile.cities')}</dt>
                <dd className="mt-0.5 text-foreground">{org.operatingCities.join(' · ')}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('organizations.profile.seats')}</dt>
                <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                  {formatNumber(org.seatsUsed)} / {formatNumber(org.seatsLimit)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('organizations.cols.optIn')}</dt>
                <dd className="mt-0.5"><AdminParticipationBadge status={org.participationStatus} /></dd>
              </div>
            </dl>
          </div>
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">{t('organizations.profile.bioEn')}</p>
              <p dir="ltr" className="mt-1 text-sm text-foreground">{org.bioEn}</p>
            </div>
            <div className="border-t border-border pt-3">
              <p className="text-xs font-medium text-muted-foreground">{t('organizations.profile.bioAr')}</p>
              <p dir="rtl" className="mt-1 text-sm text-foreground">{org.bioAr}</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'marketplaceTrust' && (
        <div className="max-w-2xl space-y-4">
          <div className="rounded-lg border border-border bg-card p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="typo-card-title">{t('organizations.trustCard.title')}</h2>
                <p className="text-xs text-muted-foreground">
                  {org.isTrusted
                    ? t('organizations.trustCard.trustedDesc')
                    : t('organizations.trustCard.standardDesc')}
                </p>
              </div>
              <AdminTrustBadge isTrusted={org.isTrusted} />
            </div>

            <div className="flex items-start gap-2.5 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{t('common.decoupledNotice')}</span>
            </div>

            {org.trustedGrantedBy && (
              <dl className="grid grid-cols-1 gap-3 border-t border-border pt-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">{t('organizations.trustCard.grantedBy')}</dt>
                  <dd className="mt-0.5 font-medium text-foreground">{org.trustedGrantedBy}</dd>
                </div>
                {org.trustedGrantedAt && (
                  <div>
                    <dt className="text-muted-foreground">{t('organizations.trustCard.grantedAt')}</dt>
                    <dd className="mt-0.5 text-foreground tabular-nums">{formatDate(org.trustedGrantedAt)}</dd>
                  </div>
                )}
                {org.trustedReason && (
                  <div className="sm:col-span-2">
                    <dt className="text-muted-foreground">{t('organizations.trustCard.lastReason')}</dt>
                    <dd className="mt-0.5 text-foreground">{org.trustedReason}</dd>
                  </div>
                )}
              </dl>
            )}

            <div className="border-t border-border pt-4">
              {org.isTrusted ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setTrustDialog('revoke')}
                >
                  <ShieldOff className="h-4 w-4" aria-hidden="true" />
                  {t('organizations.trustCard.revokeButton')}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setTrustDialog('grant')}
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {t('organizations.trustCard.grantButton')}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'listings' && (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('listings.cols.listing')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('listings.cols.price')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('listings.cols.status')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('common.actions')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {orgListings.map((l) => (
              <tr key={l.id} className="text-[13px] hover:bg-muted/40">
                <td className="px-4 py-2.5">
                  <div className="font-medium text-foreground">{l.unitNumber} · {l.projectName}</div>
                  <div className="text-xs text-muted-foreground">{l.city}</div>
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">
                  {formatMoney(l.price, l.currency, { locale })}
                </td>
                <td className="px-4 py-2.5"><AdminModerationBadge status={l.status} /></td>
                <td className="px-4 py-2.5 text-end">
                  <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                    <Link href={`/admin/moderation/${l.id}`}>{t('common.review')}</Link>
                  </Button>
                </td>
              </tr>
            ))}
            {orgListings.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-xs text-muted-foreground">
                  {t('common.noResults')}
                </td>
              </tr>
            )}
          </DataTableBody>
        </DataTableCard>
      )}

      {tab === 'subscription' && (
        <div className="max-w-xl rounded-lg border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="typo-card-title">{t('subscriptions.title')}</h2>
            <span className="rounded-sm border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {t('common.readOnly')}
            </span>
          </div>
          <Alert tone="info">{t('subscriptions.readOnlyBanner')}</Alert>
          <dl className="grid grid-cols-2 gap-4 text-xs pt-2">
            <div>
              <dt className="text-muted-foreground">{t('subscriptions.cols.plan')}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-foreground">{t(`plans.${org.plan}`)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('subscriptions.cols.billingStatus')}</dt>
              <dd className="mt-0.5"><AdminBillingBadge status={org.billingStatus} /></dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('subscriptions.cols.seats')}</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                {formatNumber(org.seatsUsed)} / {formatNumber(org.seatsLimit)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('subscriptions.cols.quotas')}</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                {formatNumber(org.publishedCount)} / {formatNumber(org.listingQuota)}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">{t('subscriptions.cols.renewal')}</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-foreground">{formatDate(org.renewalDate)}</dd>
            </div>
          </dl>
        </div>
      )}

      {tab === 'audit' && (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('audit.cols.timestamp')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('audit.cols.actor')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('audit.cols.action')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('audit.cols.reason')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {orgAudit.map((log) => (
              <tr key={log.id} className="text-[13px] hover:bg-muted/40">
                <td className="px-4 py-2.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                  {formatDate(log.createdAt)}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-foreground">{log.actorName}</td>
                <td className="px-4 py-2.5 whitespace-nowrap font-mono text-xs text-primary">{log.action}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground">{log.reason ?? '—'}</td>
              </tr>
            ))}
            {orgAudit.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-xs text-muted-foreground">
                  {t('common.noResults')}
                </td>
              </tr>
            )}
          </DataTableBody>
        </DataTableCard>
      )}

      <ReasonConfirmDialog
        open={trustDialog === 'grant'}
        onOpenChange={(o) => !o && setTrustDialog(null)}
        title={t('organizations.trustCard.grantConfirmTitle', { name: org.name })}
        description={t('organizations.trustCard.grantConfirmDesc')}
        confirmLabel={t('organizations.trustCard.grantButton')}
        loading={isMutating}
        onConfirm={(reason) => updateOrgTrust({ orgId: org.id, isTrusted: true, reason })}
      />

      <ReasonConfirmDialog
        open={trustDialog === 'revoke'}
        onOpenChange={(o) => !o && setTrustDialog(null)}
        title={t('organizations.trustCard.revokeConfirmTitle', { name: org.name })}
        description={t('organizations.trustCard.revokeConfirmDesc')}
        confirmLabel={t('organizations.trustCard.revokeButton')}
        destructive
        loading={isMutating}
        onConfirm={(reason) => updateOrgTrust({ orgId: org.id, isTrusted: false, reason })}
      />
    </div>
  )
}
