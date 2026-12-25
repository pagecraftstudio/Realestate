'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import {
  useDashboardKpis, useSalesFunnel, useRevenueChart,
  useLeadsOverTime, useLeadSources, useAgentPerformance,
  usePipelineSummary, last30Days, type DateRange,
} from '@/lib/hooks/use-analytics'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { getPipelineStageLabel } from '@/lib/contracts/pipeline-stages'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
  LoadErrorBanner,
} from '@/components/shared/data-table'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { StatCard } from '@/components/ui/stat-card'
import { DateRangeTabs } from '@/components/ui/date-range-tabs'
import {
  Users, Handshake, TrendingUp, GitBranch, Eye, Building2, AlertCircle, CreditCard, FileSpreadsheet, Award,
} from 'lucide-react'

const ABLAJ_PALETTE = [
  '#24182F',
  '#9275AA',
  '#C4B1D3',
  '#EADBCB',
  '#A49AAA',
  '#1F6E57',
  '#3B5E8A',
  '#A36B1F',
] as const

const KNOWN_LEAD_SOURCES = new Set([
  'WEBSITE',
  'FACEBOOK',
  'INSTAGRAM',
  'WHATSAPP',
  'GOOGLE_ADS',
  'PROPERTY_PORTAL',
  'REFERRAL',
  'PHONE',
  'WALK_IN',
  'MANUAL',
  'IMPORT',
  'OTHER',
])

const FUNNEL_STATUSES = new Set([
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'UNQUALIFIED',
  'VIEWING_SCHEDULED',
  'VIEWING_COMPLETED',
  'NEGOTIATION',
  'RESERVED',
  'WON',
  'LOST',
])

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="mb-4 text-start text-sm font-semibold text-foreground">{title}</p>
      {children}
    </div>
  )
}

function QueryErrorState({
  message,
  retryLabel,
  onRetry,
}: {
  message: string
  retryLabel: string
  onRetry: () => void
}) {
  return (
    <div className="flex h-48 flex-col items-center justify-center gap-2 text-center">
      <p className="text-sm text-destructive">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="text-xs font-medium text-primary underline-offset-4 hover:underline"
      >
        {retryLabel}
      </button>
    </div>
  )
}

export function AnalyticsClient() {
  const tAnalytics = useTranslations('analytics')
  const tCharts = useTranslations('analytics.charts')
  const tDashCharts = useTranslations('dashboard.charts')
  const tDashKpis = useTranslations('dashboard.kpis')
  const tAnalyticsKpis = useTranslations('analytics.kpis')
  const tCols = useTranslations('analytics.leaderboard.cols')
  const tSources = useTranslations('leads.sources')
  const tStatuses = useTranslations('leads.statuses')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { locale, dir, formatAmount, formatNumber, formatPercent, formatChartPeriod } = useFormatters()

  const [range, setRange] = useState<DateRange>(last30Days())
  const { data: kpis,     isLoading: kpiLoad,  isError: kpiErr,  refetch: refetchKpis  } = useDashboardKpis({ from: range.from, to: range.to })
  const { data: revenue,  isLoading: revLoad,  isError: revErr,  refetch: refetchRev   } = useRevenueChart({ from: range.from, to: range.to })
  const { data: leadsOT,  isLoading: lotLoad,  isError: lotErr,  refetch: refetchLot   } = useLeadsOverTime({ from: range.from, to: range.to })
  const { data: funnel,   isLoading: funLoad,  isError: funErr,  refetch: refetchFun   } = useSalesFunnel({ from: range.from, to: range.to })
  const { data: sources,  isLoading: srcLoad,  isError: srcErr,  refetch: refetchSrc   } = useLeadSources({ from: range.from, to: range.to })
  const { data: agents,   isLoading: agLoad,   isError: agErr,   refetch: refetchAg    } = useAgentPerformance({ from: range.from, to: range.to })
  const { data: pipeline, isLoading: pipeLoad, isError: pipeErr, refetch: refetchPipe  } = usePipelineSummary()

  function getSourceLabel(source?: string | null) {
    if (!source) return tCommon('unknown')
    const key = source.toUpperCase()
    if (KNOWN_LEAD_SOURCES.has(key)) return tSources(key as never)
    return source.toLowerCase().replace(/_/g, ' ')
  }

  function getStageLabel(stage: string) {
    if (FUNNEL_STATUSES.has(stage)) return tStatuses(stage as never)
    return stage.replace(/_/g, ' ')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={tAnalytics('title')}
        description={tAnalytics('subtitle')}
        className="mb-0"
        actions={
          <>
            <DateRangeTabs value={range} onChange={setRange} />
            <Button variant="outline" size="sm" asChild>
              <Link href="/reports">
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                {tAnalytics('openReports')}
              </Link>
            </Button>
          </>
        }
      />

      {kpiErr && <LoadErrorBanner onRetry={() => void refetchKpis()} />}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label={tDashKpis('totalLeads')}
          value={kpis?.leads.total ?? 0}
          sub={tDashKpis('qualifiedCount', { count: formatNumber(kpis?.leads.qualified ?? 0) })}
          icon={Users}
          accent="indigo"
          loading={kpiLoad}
        />
        <StatCard
          label={tDashKpis('dealsClosed')}
          value={kpis?.deals.closed ?? 0}
          sub={tDashKpis('conversionRate', { rate: formatPercent(kpis?.deals.conversionRate ?? 0) })}
          icon={Handshake}
          accent="green"
          loading={kpiLoad}
        />
        <StatCard
          label={tDashKpis('revenue')}
          value={formatAmount(kpis?.deals.totalRevenue ?? 0)}
          sub={tDashKpis('avgDeal', { amount: formatAmount(kpis?.deals.avgDealValue ?? 0) })}
          icon={TrendingUp}
          accent="green"
          loading={kpiLoad}
        />
        <StatCard
          label={tDashKpis('pipelineValue')}
          value={formatAmount(kpis?.pipeline.value ?? 0)}
          sub={tDashKpis('activeDealsCount', { count: formatNumber(kpis?.pipeline.dealCount ?? 0) })}
          icon={GitBranch}
          accent="indigo"
          loading={kpiLoad}
        />
        <StatCard
          label={tDashKpis('viewings')}
          value={kpis?.viewings.scheduled ?? 0}
          sub={tDashKpis('completedCount', { count: formatNumber(kpis?.viewings.completed ?? 0) })}
          icon={Eye}
          loading={kpiLoad}
        />
        <StatCard
          label={tAnalyticsKpis('reservations')}
          value={kpis?.reservations.active ?? 0}
          sub={tAnalyticsKpis('activeSub')}
          icon={Building2}
          loading={kpiLoad}
        />
        <StatCard
          label={tAnalyticsKpis('overdueInstallments')}
          value={kpis?.installments.overdueCount ?? 0}
          sub={formatAmount(kpis?.installments.overdueAmount ?? 0)}
          icon={AlertCircle}
          accent={kpis?.installments.overdueCount ? 'red' : 'default'}
          loading={kpiLoad}
        />
        <StatCard
          label={tAnalyticsKpis('collected')}
          value={formatAmount(kpis?.deals.totalPaymentsCollected ?? 0)}
          icon={CreditCard}
          accent="green"
          loading={kpiLoad}
        />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title={tCharts('revenueOverTime')}>
          {revLoad ? (
            <div className="h-48 animate-pulse rounded bg-muted" />
          ) : revErr ? (
            <QueryErrorState
              message={tErrors('loadFailed')}
              retryLabel={tCommon('retry')}
              onRetry={() => void refetchRev()}
            />
          ) : !(revenue?.series ?? []).length ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
              {tCharts('noData')}
            </div>
          ) : (
            <div dir="ltr" role="img" aria-label={tDashCharts('revenueChartAria')}>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={revenue?.series ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="period"
                    tickFormatter={(v) => formatChartPeriod(v)}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => formatNumber(v, { compact: true, maximumFractionDigits: 1 })}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                  />
                  <Tooltip
                    content={({ active, payload, label }: any) => {
                      if (!active || !payload?.length) return null
                      return (
                        <div
                          dir={dir}
                          className="rounded-lg border border-border bg-popover px-3 py-2 text-start text-sm shadow-lg"
                        >
                          <p className="mb-1 text-xs text-muted-foreground">{formatChartPeriod(label)}</p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {tCharts('revenueSeriesLabel')}: {formatAmount(payload[0]?.value ?? 0)}
                          </p>
                        </div>
                      )
                    }}
                  />
                  <Bar dataKey="revenue" fill={ABLAJ_PALETTE[0]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard title={tCharts('leadsOverTime')}>
          {lotLoad ? (
            <div className="h-48 animate-pulse rounded bg-muted" />
          ) : lotErr ? (
            <QueryErrorState
              message={tErrors('loadFailed')}
              retryLabel={tCommon('retry')}
              onRetry={() => void refetchLot()}
            />
          ) : !(leadsOT?.series ?? []).length ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
              {tCharts('noData')}
            </div>
          ) : (
            <div dir="ltr" role="img" aria-label={tCharts('leadsChartAria')}>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={leadsOT?.series ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="period"
                    tickFormatter={(v) => formatChartPeriod(v)}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => formatNumber(v)}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload, label }: any) => {
                      if (!active || !payload?.length) return null
                      return (
                        <div
                          dir={dir}
                          className="rounded-lg border border-border bg-popover px-3 py-2 text-start text-sm shadow-lg"
                        >
                          <p className="mb-1 text-xs text-muted-foreground">{formatChartPeriod(label)}</p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {tCharts('leadsSeriesLabel')}: {formatNumber(payload[0]?.value ?? 0)}
                          </p>
                        </div>
                      )
                    }}
                  />
                  <Line type="monotone" dataKey="count" stroke={ABLAJ_PALETTE[1]} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title={tCharts('salesFunnel')}>
          {funLoad ? (
            <div className="h-48 animate-pulse rounded bg-muted" />
          ) : funErr ? (
            <QueryErrorState
              message={tErrors('loadFailed')}
              retryLabel={tCommon('retry')}
              onRetry={() => void refetchFun()}
            />
          ) : !(funnel?.funnel ?? []).length ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
              {tDashCharts('funnelNoData')}
            </div>
          ) : (
            <div className="space-y-2.5">
              {(funnel?.funnel ?? []).map((s, i) => {
                const max = funnel?.funnel[0]?.count ?? 1
                const pct = max > 0 ? (s.count / max) * 100 : 0
                return (
                  <div key={s.stage}>
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                      <span>{getStageLabel(s.stage)}</span>
                      <span className="tabular-nums">
                        {formatNumber(s.count)}
                        {s.conversionFromPrev !== null ? ` · ${formatPercent(s.conversionFromPrev)}` : ''}
                      </span>
                    </div>
                    <div className="h-5 overflow-hidden rounded bg-muted">
                      <div
                        className="h-full rounded transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: ABLAJ_PALETTE[i % ABLAJ_PALETTE.length],
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </ChartCard>

        <ChartCard title={tCharts('leadSources')}>
          {srcLoad ? (
            <div className="h-48 animate-pulse rounded bg-muted" />
          ) : srcErr ? (
            <QueryErrorState
              message={tErrors('loadFailed')}
              retryLabel={tCommon('retry')}
              onRetry={() => void refetchSrc()}
            />
          ) : !(sources ?? []).length ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
              {tDashCharts('sourcesNoData')}
            </div>
          ) : (
            <div className="space-y-3">
              <div dir="ltr" role="img" aria-label={tDashCharts('sourcesChartAria')}>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={sources ?? []}
                      dataKey="count"
                      nameKey="source"
                      cx="50%"
                      cy="50%"
                      outerRadius={75}
                      strokeWidth={0}
                      label={({ source, percentage }: { source: string; percentage?: number }) =>
                        `${getSourceLabel(source)} ${formatPercent(percentage ?? 0)}`
                      }
                      labelLine={false}
                    >
                      {(sources ?? []).map((_, i) => (
                        <Cell key={i} fill={ABLAJ_PALETTE[i % ABLAJ_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }: any) => {
                        if (!active || !payload?.length) return null
                        const d = payload[0]
                        return (
                          <div
                            dir={dir}
                            className="rounded-lg border border-border bg-popover px-3 py-2 text-start text-sm shadow-lg"
                          >
                            <p className="font-medium text-foreground">{getSourceLabel(d.name)}</p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {tDashCharts('sourcesTooltip', {
                                count:   formatNumber(d.payload?.count ?? 0),
                                percent: formatPercent(d.payload?.percentage ?? 0),
                              })}
                            </p>
                          </div>
                        )
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                {(sources ?? []).map((s, i) => (
                  <div key={s.source} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: ABLAJ_PALETTE[i % ABLAJ_PALETTE.length] }}
                    />
                    <span className="text-muted-foreground">{getSourceLabel(s.source)}</span>
                    <span className="font-medium text-foreground tabular-nums">
                      {formatPercent(s.percentage)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Pipeline by stage */}
      <ChartCard title={tCharts('pipelineByStage')}>
        {pipeLoad ? (
          <div className="h-32 animate-pulse rounded bg-muted" />
        ) : pipeErr ? (
          <QueryErrorState
            message={tErrors('loadFailed')}
            retryLabel={tCommon('retry')}
            onRetry={() => void refetchPipe()}
          />
        ) : !(pipeline ?? []).length ? (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
            {tDashCharts('pipelineNoData')}
          </div>
        ) : (
          <div dir="ltr" role="img" aria-label={tDashCharts('pipelineChartAria')}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={pipeline ?? []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatNumber(v, { compact: true, maximumFractionDigits: 1 })}
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="stage"
                  tickFormatter={(v) => getPipelineStageLabel(v, locale)}
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                  width={140}
                />
                <Tooltip
                  content={({ active, payload, label }: any) => {
                    if (!active || !payload?.length) return null
                    return (
                      <div
                        dir={dir}
                        className="rounded-lg border border-border bg-popover px-3 py-2 text-start text-sm shadow-lg"
                      >
                        <p className="font-medium text-foreground">
                          {getPipelineStageLabel(label, locale)}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {tDashCharts('pipelineDealsCount', {
                            count: formatNumber(payload[0]?.payload?.dealCount ?? 0),
                          })}
                        </p>
                        <p className="text-xs font-medium text-foreground tabular-nums">
                          {tCharts('pipelineValueLabel')}: {formatAmount(payload[0]?.value ?? 0)}
                        </p>
                      </div>
                    )
                  }}
                />
                <Bar dataKey="totalValue" fill={ABLAJ_PALETTE[1]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* Agent leaderboard */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-accent" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-foreground">{tAnalytics('leaderboard.title')}</h2>
        </div>
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{tCols('rank')}</DataTableHeaderCell>
              <DataTableHeaderCell>{tCols('agent')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{tCols('leads')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{tCols('viewings')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{tCols('deals')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{tCols('revenue')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{tCols('conv')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{tCols('commission')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {agLoad ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  {tCommon('loading')}
                </td>
              </tr>
            ) : agErr ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-destructive">{tErrors('loadFailed')}</span>
                    <button
                      type="button"
                      onClick={() => void refetchAg()}
                      className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {tCommon('retry')}
                    </button>
                  </div>
                </td>
              </tr>
            ) : !agents?.length ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  {tAnalytics('leaderboard.noData')}
                </td>
              </tr>
            ) : (
              agents.map((a, i) => (
                <tr
                  key={a.agentId}
                  className={i === 0 ? 'bg-accent/10 transition-colors' : 'transition-colors hover:bg-muted/40'}
                >
                  <td className="px-4 py-3 text-start text-xs font-semibold text-muted-foreground tabular-nums">
                    {formatNumber(i + 1)}
                  </td>
                  <td className="px-4 py-3 text-start whitespace-nowrap">
                    <AgentAvatar
                      agent={{
                        id: a.agentId,
                        profile: { firstName: a.name, lastName: null, avatarUrl: null },
                      }}
                      size="sm"
                    />
                  </td>
                  <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">{formatNumber(a.leads)}</td>
                  <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">{formatNumber(a.viewings)}</td>
                  <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">{formatNumber(a.deals)}</td>
                  <td className="px-4 py-3 text-end font-medium text-foreground tabular-nums">{formatAmount(a.revenue)}</td>
                  <td className="px-4 py-3 text-end">
                    <Badge tone={a.conversionRate >= 20 ? 'success' : 'neutral'} className="tabular-nums">
                      {formatPercent(a.conversionRate, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">{formatAmount(a.commission)}</td>
                </tr>
              ))
            )}
          </DataTableBody>
        </DataTableCard>
      </div>
    </div>
  )
}
