'use client'

import { useLocale, useTranslations } from 'next-intl'
import { Building2, Layers, MessageSquare, Clock } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/ui/stat-card'
import { ANALYTICS_TREND, useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'

export function AdminAnalyticsView() {
  const t = useTranslations('superadmin')
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const { formatNumber } = useFormatters()
  const { organizations, listings } = useSuperadminState()

  const totalViews = listings.reduce((sum, l) => sum + l.viewsCount, 0) + 18420
  const totalSaves = Math.round(totalViews * 0.14)
  const totalInquiries = listings.reduce((sum, l) => sum + l.inquiriesCount, 0) + 1414
  const totalViewings = Math.round(totalInquiries * 0.36)

  const funnel = [
    { label: t('analytics.funnelViews'), value: totalViews, tone: 'bg-primary' },
    { label: t('analytics.funnelSaves'), value: totalSaves, tone: 'bg-primary/75' },
    { label: t('analytics.funnelInquiries'), value: totalInquiries, tone: 'bg-accent' },
    { label: t('analytics.funnelViewings'), value: totalViewings, tone: 'bg-success' },
  ]
  const maxFunnel = Math.max(1, funnel[0].value)

  const cityCounts = listings.reduce<Record<string, number>>((acc, item) => {
    acc[item.city] = (acc[item.city] ?? 0) + Math.max(1, item.inquiriesCount)
    return acc
  }, {})
  const topCities = Object.entries(cityCounts)
    .map(([city, score]) => ({ city, score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
  const maxCity = Math.max(1, ...topCities.map((c) => c.score))

  const under12 = listings.filter((l) => l.slaAgeHours < 12).length + 14
  const mid12to24 = listings.filter((l) => l.slaAgeHours >= 12 && l.slaAgeHours <= 24).length + 9
  const over24 = listings.filter((l) => l.slaAgeHours > 24).length
  const totalSla = Math.max(1, under12 + mid12to24 + over24)

  const slaBuckets = [
    { label: t('analytics.slaUnder12'), count: under12, pct: Math.round((under12 / totalSla) * 100), color: 'bg-success' },
    { label: t('analytics.sla12to24'), count: mid12to24, pct: Math.round((mid12to24 / totalSla) * 100), color: 'bg-info' },
    { label: t('analytics.slaOver24'), count: over24, pct: Math.round((over24 / totalSla) * 100), color: 'bg-warning' },
  ]

  const maxTrendOrgs = Math.max(1, ...ANALYTICS_TREND.map((p) => p.optedInOrgs))
  const maxTrendListings = Math.max(1, ...ANALYTICS_TREND.map((p) => p.publishedListings))

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('analytics.title')}
        description={t('analytics.subtitle')}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={t('overview.kpis.activeMarketplace')}
          value={formatNumber(organizations.filter((o) => o.participationStatus === 'ACTIVE').length)}
          icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label={t('overview.kpis.publishedListings')}
          value={formatNumber(listings.filter((l) => l.status === 'PUBLISHED').length)}
          icon={<Layers className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label={t('overview.kpis.inquiries30d')}
          value={formatNumber(totalInquiries)}
          icon={<MessageSquare className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label={t('overview.avgReviewSla')}
          value={t('overview.slaHours', { hours: formatNumber(16.4) })}
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Discovery Funnel */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h2 className="typo-card-title">{t('analytics.funnelTitle')}</h2>
          <div className="space-y-3.5">
            {funnel.map((step) => {
              const pct = Math.max(6, Math.round((step.value / maxFunnel) * 100))
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{step.label}</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatNumber(step.value)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${step.tone}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Moderation Turnaround SLA */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h2 className="typo-card-title">{t('analytics.slaTitle')}</h2>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
            {slaBuckets.map((bucket) => (
              <div
                key={bucket.label}
                className={`${bucket.color} h-full transition-all duration-300`}
                style={{ width: `${bucket.pct}%` }}
              />
            ))}
          </div>
          <div className="space-y-3 pt-1">
            {slaBuckets.map((bucket) => (
              <div key={bucket.label} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${bucket.color}`} aria-hidden="true" />
                  <span className="text-foreground font-medium">{bucket.label}</span>
                </div>
                <div className="tabular-nums text-muted-foreground">
                  <span className="font-semibold text-foreground">{formatNumber(bucket.count)}</span>
                  <span> ({formatNumber(bucket.pct)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Performing Cities */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h2 className="typo-card-title">{t('analytics.topCities')}</h2>
          <div className="space-y-3">
            {topCities.map((row) => {
              const pct = Math.max(10, Math.round((row.score / maxCity) * 100))
              return (
                <div key={row.city} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{row.city}</span>
                    <span className="font-semibold text-muted-foreground tabular-nums">
                      {formatNumber(row.score)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Opt-In Adoption Over Time (Pure CSS Paired Bars) */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="typo-card-title">{t('analytics.adoptionByMonth')}</h2>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-primary" aria-hidden="true" />
                {t('overview.kpis.publishedListings')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-accent" aria-hidden="true" />
                {t('overview.kpis.activeMarketplace')}
              </span>
            </div>
          </div>
          <div className="flex h-48 items-end gap-3 pt-4">
            {ANALYTICS_TREND.map((point) => {
              const listPct = Math.max(10, Math.round((point.publishedListings / maxTrendListings) * 100))
              const orgPct = Math.max(10, Math.round((point.optedInOrgs / maxTrendOrgs) * 100))
              return (
                <div key={point.month} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-36 w-full items-end justify-center gap-1">
                    <div
                      className="flex-1 max-w-[18px] rounded-t-sm bg-primary transition-all duration-300"
                      style={{ height: `${listPct}%` }}
                      title={String(point.publishedListings)}
                    />
                    <div
                      className="flex-1 max-w-[18px] rounded-t-sm bg-accent transition-all duration-300"
                      style={{ height: `${orgPct}%` }}
                      title={String(point.optedInOrgs)}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {locale === 'ar' ? point.monthAr : point.month}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
