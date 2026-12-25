'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Lock } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { Alert } from '@/components/ui/alert'
import { badgeStyles } from '@/components/ui/badge'
import {
  AdminBillingBadge,
  AdminTrustBadge,
} from '@/components/modules/superadmin/admin-status-badges'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { cn } from '@/lib/utils'

export function AdminSubscriptionsView() {
  const t = useTranslations('superadmin')
  const { formatNumber, formatDate } = useFormatters()
  const { organizations } = useSuperadminState()

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('subscriptions.title')}
        description={t('subscriptions.subtitle')}
        actions={
          <span className={cn(badgeStyles({ tone: 'neutral' }), 'border-border bg-muted text-muted-foreground')}>
            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t('common.readOnly')}</span>
          </span>
        }
      />

      <Alert tone="info">{t('subscriptions.readOnlyBanner')}</Alert>

      <DataTableCard>
        <DataTableHead>
          <tr>
            <DataTableHeaderCell>{t('subscriptions.cols.organization')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('subscriptions.cols.plan')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('subscriptions.cols.billingStatus')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('organizations.cols.trust')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('subscriptions.cols.seats')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('subscriptions.cols.quotas')}</DataTableHeaderCell>
            <DataTableHeaderCell align="end">{t('subscriptions.cols.renewal')}</DataTableHeaderCell>
          </tr>
        </DataTableHead>
        <DataTableBody>
          {organizations.map((org) => {
            const seatPct = Math.min(100, Math.round((org.seatsUsed / Math.max(1, org.seatsLimit)) * 100))
            const quotaPct = Math.min(100, Math.round((org.publishedCount / Math.max(1, org.listingQuota)) * 100))
            return (
              <tr key={org.id} className="text-[13px] transition-colors hover:bg-muted/40">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/organizations/${org.id}`}
                    className="font-semibold text-foreground hover:text-primary"
                  >
                    {org.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">{org.ownerEmail}</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold text-foreground">
                  {t(`plans.${org.plan}`)}
                </td>
                <td className="px-4 py-3">
                  <AdminBillingBadge status={org.billingStatus} />
                </td>
                <td className="px-4 py-3">
                  <AdminTrustBadge isTrusted={org.isTrusted} />
                </td>
                <td className="px-4 py-3 min-w-[140px]">
                  <div className="flex items-center justify-between text-xs tabular-nums mb-1">
                    <span className="font-medium text-foreground">{formatNumber(org.seatsUsed)}</span>
                    <span className="text-muted-foreground">/ {formatNumber(org.seatsLimit)}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        seatPct >= 90 ? 'bg-warning' : 'bg-primary',
                      )}
                      style={{ width: `${seatPct}%` }}
                    />
                  </div>
                </td>
                <td className="px-4 py-3 min-w-[140px]">
                  <div className="flex items-center justify-between text-xs tabular-nums mb-1">
                    <span className="font-medium text-foreground">{formatNumber(org.publishedCount)}</span>
                    <span className="text-muted-foreground">/ {formatNumber(org.listingQuota)}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${quotaPct}%` }}
                    />
                  </div>
                </td>
                <td className="px-4 py-3 text-end whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                  {formatDate(org.renewalDate)}
                </td>
              </tr>
            )
          })}
        </DataTableBody>
      </DataTableCard>

      <p className="text-xs text-muted-foreground">{t('common.decoupledNotice')}</p>
    </div>
  )
}
