'use client'

import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import {
  Building2,
  ClipboardCheck,
  ShieldCheck,
  Layers,
  Store,
  MessageSquare,
  ArrowRight,
  Clock,
} from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { StatCard } from '@/components/ui/stat-card'
import {
  AdminModerationBadge,
  AdminTrustBadge,
} from '@/components/modules/superadmin/admin-status-badges'
import {
  ANALYTICS_TREND,
  useSuperadminState,
} from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { formatMoney } from '@/lib/currency'

export function AdminOverviewView() {
  const t = useTranslations('superadmin')
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const { formatNumber, formatDate } = useFormatters()
  const { organizations, listings, auditLogs, pendingReviewsCount } = useSuperadminState()

  const activeMarketplaceOrgs = organizations.filter((o) => o.participationStatus === 'ACTIVE').length
  const trustedOrgs = organizations.filter((o) => o.isTrusted).length
  const publishedListings = listings.filter((l) => l.status === 'PUBLISHED').length
  const totalInquiries = listings.reduce((acc, l) => acc + l.inquiriesCount, 0) + 1414

  const urgentQueue = [...listings]
    .filter((l) => l.status === 'PENDING_REVIEW' || l.status === 'APPEALED' || l.status === 'RESUBMISSION_REQUIRED')
    .sort((a, b) => b.slaAgeHours - a.slaAgeHours)
    .slice(0, 5)

  const maxTrend = Math.max(...ANALYTICS_TREND.map((p) => p.publishedListings))

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('overview.title')}
        description={t('overview.subtitle')}
        actions={
          <Button asChild size="sm">
            <Link href="/admin/moderation">
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              {t('overview.viewAllQueue')}
            </Link>
          </Button>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label={t('overview.kpis.totalTenants')}
          value={formatNumber(organizations.length)}
          icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label={t('overview.kpis.activeMarketplace')}
          value={formatNumber(activeMarketplaceOrgs)}
          icon={<Store className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label={t('overview.kpis.trustedOrgs')}
          value={formatNumber(trustedOrgs)}
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label={t('overview.kpis.pendingReviews')}
          value={formatNumber(pendingReviewsCount)}
          icon={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label={t('overview.kpis.publishedListings')}
          value={formatNumber(publishedListings)}
          icon={<Layers className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label={t('overview.kpis.inquiries30d')}
          value={formatNumber(totalInquiries)}
          icon={<MessageSquare className="h-4 w-4" aria-hidden="true" />}
        />
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Urgent Queue Preview */}
        <section className="space-y-3 xl:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="typo-section-title">{t('overview.urgentQueue')}</h2>
            <Link
              href="/admin/moderation"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <span>{t('overview.viewAllQueue')}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
          <DataTableCard>
            <DataTableHead>
              <tr>
                <DataTableHeaderCell>{t('moderation.cols.listing')}</DataTableHeaderCell>
                <DataTableHeaderCell>{t('moderation.cols.price')}</DataTableHeaderCell>
                <DataTableHeaderCell>{t('moderation.cols.trust')}</DataTableHeaderCell>
                <DataTableHeaderCell>{t('moderation.cols.age')}</DataTableHeaderCell>
                <DataTableHeaderCell>{t('moderation.cols.status')}</DataTableHeaderCell>
                <DataTableHeaderCell align="end">{t('common.actions')}</DataTableHeaderCell>
              </tr>
            </DataTableHead>
            <DataTableBody>
              {urgentQueue.map((item) => (
                <tr key={item.id} className="text-[13px] transition-colors hover:bg-muted/40">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-foreground">{item.unitNumber} · {item.projectName}</div>
                    <div className="text-xs text-muted-foreground">{item.organizationName}</div>
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap font-medium tabular-nums">
                    {formatMoney(item.price, item.currency, { locale })}
                  </td>
                  <td className="px-4 py-2.5">
                    <AdminTrustBadge isTrusted={item.organizationTrusted} />
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">
                    <span className={item.slaAgeHours > 24 ? 'inline-flex items-center gap-1 font-semibold text-warning' : 'inline-flex items-center gap-1 text-muted-foreground'}>
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {t('common.hoursAgo', { hours: formatNumber(item.slaAgeHours) })}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <AdminModerationBadge status={item.status} />
                  </td>
                  <td className="px-4 py-2.5 text-end">
                    <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                      <Link href={`/admin/moderation/${item.id}`}>{t('common.review')}</Link>
                    </Button>
                  </td>
                </tr>
              ))}
              {urgentQueue.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted-foreground">
                    {t('common.noResults')}
                  </td>
                </tr>
              )}
            </DataTableBody>
          </DataTableCard>
        </section>

        {/* Adoption Trend Card (pure CSS/SVG bar chart — zero Recharts TS issues) */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="space-y-0.5">
            <h2 className="typo-card-title">{t('overview.adoptionTrend')}</h2>
            <p className="text-xs text-muted-foreground">{t('overview.adoptionSubtitle')}</p>
          </div>
          <div className="flex h-44 items-end gap-3 pt-4">
            {ANALYTICS_TREND.map((point) => {
              const pct = Math.max(12, Math.round((point.publishedListings / maxTrend) * 100))
              return (
                <div key={point.month} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-foreground tabular-nums">
                    {formatNumber(point.publishedListings)}
                  </span>
                  <div className="flex h-32 w-full items-end overflow-hidden rounded-sm bg-muted/60">
                    <div
                      className="w-full rounded-t-sm bg-primary transition-all duration-300"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {locale === 'ar' ? point.monthAr : point.month}
                  </span>
                </div>
              )
            })}
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
            <span className="text-muted-foreground">{t('overview.avgReviewSla')}</span>
            <span className="font-semibold text-foreground tabular-nums">
              {t('overview.slaHours', { hours: formatNumber(16.4) })}
            </span>
          </div>
        </section>
      </div>

      {/* Recent Audit Activity */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="typo-section-title">{t('overview.recentAudit')}</h2>
          <Link
            href="/admin/audit-logs"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <span>{t('overview.viewAllAudit')}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('audit.cols.timestamp')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('audit.cols.actor')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('audit.cols.action')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('audit.cols.target')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('audit.cols.reason')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {auditLogs.slice(0, 5).map((log) => (
              <tr key={log.id} className="text-[13px] hover:bg-muted/40">
                <td className="px-4 py-2.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                  {formatDate(log.createdAt)}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap font-medium text-foreground">
                  {log.actorName}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap font-mono text-xs text-primary">
                  {log.action}
                </td>
                <td className="px-4 py-2.5 text-foreground">{log.targetLabel}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground max-w-md truncate">
                  {log.reason ?? '—'}
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTableCard>
      </section>
    </div>
  )
}
