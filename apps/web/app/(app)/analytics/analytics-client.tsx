'use client'

import { useState } from 'react'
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
import { StatCard } from '@/components/ui/stat-card'
import { DateRangeTabs } from '@/components/ui/date-range-tabs'
import {
  Users, Handshake, TrendingUp, GitBranch, Eye, Building2, AlertCircle, CreditCard, Award,
} from 'lucide-react'

const PIE_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#14b8a6']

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
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-sm font-semibold text-foreground mb-4 text-start">{title}</p>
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
    <div className="h-48 flex flex-col items-center justify-center gap-2 text-center">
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {tAnalytics('title')}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {tAnalytics('subtitle')}
          </p>
        </div>
        <DateRangeTabs value={range} onChange={setRange} />
      </div>

      {kpiErr && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>{tErrors('loadFailed')}</span>
          <button
            type="button"
            onClick={() => void refetchKpis()}
            className="rounded-md border border-destructive/40 px-2.5 py-1 text-xs font-medium hover:bg-destructive/10"
          >
            {tCommon('retry')}
          </button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title={tCharts('revenueOverTime')}>
          {revLoad ? (
            <div className="h-48 animate-pulse bg-muted rounded" />
          ) : revErr ? (
            <QueryErrorState
              message={tErrors('loadFailed')}
              retryLabel={tCommon('retry')}
              onRetry={() => void refetchRev()}
            />
          ) : !(revenue?.series ?? []).length ? (
            <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
              {tCharts('noData')}
            </div>
          ) : (
            <div dir="ltr" role="img" aria-label={tDashCharts('revenueChartAria')}>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={revenue?.series ?? []}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="period" tickFormatter={(v) => formatChartPeriod(v)} tick={{ fontSize: 11 }} />
                  <YAxis
                    tickFormatter={(v) => formatNumber(v, { compact: true, maximumFractionDigits: 1 })}
                    tick={{ fontSize: 11 }}
                    width={48}
                  />
                  <Tooltip
                    content={({ active, payload, label }: any) => {
                      if (!active || !payload?.length) return null
                      return (
                        <div
                          dir={dir}
                          className="rounded-lg bg-popover border border-border px-3 py-2 shadow-lg text-sm text-start"
                        >
                          <p className="text-muted-foreground text-xs mb-1">{formatChartPeriod(label)}</p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {tCharts('revenueSeriesLabel')}: {formatAmount(payload[0]?.value ?? 0)}
                          </p>
                        </div>
                      )
                    }}
                  />
                  <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard title={tCharts('leadsOverTime')}>
          {lotLoad ? (
            <div className="h-48 animate-pulse bg-muted rounded" />
          ) : lotErr ? (
            <QueryErrorState
              message={tErrors('loadFailed')}
              retryLabel={tCommon('retry')}
              onRetry={() => void refetchLot()}
            />
          ) : !(leadsOT?.series ?? []).length ? (
            <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
              {tCharts('noData')}
            </div>
          ) : (
            <div dir="ltr" role="img" aria-label={tCharts('leadsChartAria')}>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={leadsOT?.series ?? []}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="period" tickFormatter={(v) => formatChartPeriod(v)} tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => formatNumber(v)} tick={{ fontSize: 11 }} />
                  <Tooltip
                    content={({ active, payload, label }: any) => {
                      if (!active || !payload?.length) return null
                      return (
                        <div
                          dir={dir}
                          className="rounded-lg bg-popover border border-border px-3 py-2 shadow-lg text-sm text-start"
                        >
                          <p className="text-muted-foreground text-xs mb-1">{formatChartPeriod(label)}</p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {tCharts('leadsSeriesLabel')}: {formatNumber(payload[0]?.value ?? 0)}
                          </p>
                        </div>
                      )
                    }}
                  />
                  <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title={tCharts('salesFunnel')}>
          {funLoad ? (
            <div className="h-48 animate-pulse bg-muted rounded" />
          ) : funErr ? (
            <QueryErrorState
              message={tErrors('loadFailed')}
              retryLabel={tCommon('retry')}
              onRetry={() => void refetchFun()}
            />
          ) : !(funnel?.funnel ?? []).length ? (
            <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
              {tDashCharts('funnelNoData')}
            </div>
          ) : (
            <div className="space-y-2">
              {(funnel?.funnel ?? []).map((s, i) => {
                const max = funnel?.funnel[0]?.count ?? 1
                const pct = max > 0 ? (s.count / max) * 100 : 0
                return (
                  <div key={s.stage}>
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>{getStageLabel(s.stage)}</span>
                      <span className="tabular-nums">
                        {formatNumber(s.count)}
                        {s.conversionFromPrev !== null ? ` · ${formatPercent(s.conversionFromPrev)}` : ''}
                      </span>
                    </div>
                    <div className="h-5 rounded bg-muted overflow-hidden">
                      <div
                        className="h-full rounded"
                        style={{ width: `${pct}%`, background: `hsl(${240 - i * 20},70%,55%)` }}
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
            <div className="h-48 animate-pulse bg-muted rounded" />
          ) : srcErr ? (
            <QueryErrorState
              message={tErrors('loadFailed')}
              retryLabel={tCommon('retry')}
              onRetry={() => void refetchSrc()}
            />
          ) : !(sources ?? []).length ? (
            <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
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
                      label={({ source, percentage }: { source: string; percentage?: number }) =>
                        `${getSourceLabel(source)} ${formatPercent(percentage ?? 0)}`
                      }
                      labelLine={false}
                    >
                      {(sources ?? []).map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }: any) => {
                        if (!active || !payload?.length) return null
                        const d = payload[0]
                        return (
                          <div
                            dir={dir}
                            className="rounded-lg bg-popover border border-border px-3 py-2 shadow-lg text-sm text-start"
                          >
                            <p className="font-medium text-foreground">{getSourceLabel(d.name)}</p>
                            <p className="text-muted-foreground text-xs tabular-nums">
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
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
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
          <div className="h-32 animate-pulse bg-muted rounded" />
        ) : pipeErr ? (
          <QueryErrorState
            message={tErrors('loadFailed')}
            retryLabel={tCommon('retry')}
            onRetry={() => void refetchPipe()}
          />
        ) : !(pipeline ?? []).length ? (
          <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">
            {tDashCharts('pipelineNoData')}
          </div>
        ) : (
          <div dir="ltr" role="img" aria-label={tDashCharts('pipelineChartAria')}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={pipeline ?? []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatNumber(v, { compact: true, maximumFractionDigits: 1 })}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="stage"
                  tickFormatter={(v) => getPipelineStageLabel(v, locale)}
                  tick={{ fontSize: 11 }}
                  width={140}
                />
                <Tooltip
                  content={({ active, payload, label }: any) => {
                    if (!active || !payload?.length) return null
                    return (
                      <div
                        dir={dir}
                        className="rounded-lg bg-popover border border-border px-3 py-2 shadow-lg text-sm text-start"
                      >
                        <p className="font-medium text-foreground">
                          {getPipelineStageLabel(label, locale)}
                        </p>
                        <p className="text-muted-foreground text-xs tabular-nums">
                          {tDashCharts('pipelineDealsCount', {
                            count: formatNumber(payload[0]?.payload?.dealCount ?? 0),
                          })}
                        </p>
                        <p className="text-foreground text-xs font-medium tabular-nums">
                          {tCharts('pipelineValueLabel')}: {formatAmount(payload[0]?.value ?? 0)}
                        </p>
                      </div>
                    )
                  }}
                />
                <Bar dataKey="totalValue" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* Agent leaderboard */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-border flex items-center gap-2">
          <Award className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          <p className="text-sm font-semibold">{tAnalytics('leaderboard.title')}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40">
              <tr>
                <th className="px-4 py-2.5 text-start text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                  {tCols('rank')}
                </th>
                <th className="px-4 py-2.5 text-start text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                  {tCols('agent')}
                </th>
                <th className="px-4 py-2.5 text-end text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                  {tCols('leads')}
                </th>
                <th className="px-4 py-2.5 text-end text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                  {tCols('viewings')}
                </th>
                <th className="px-4 py-2.5 text-end text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                  {tCols('deals')}
                </th>
                <th className="px-4 py-2.5 text-end text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                  {tCols('revenue')}
                </th>
                <th className="px-4 py-2.5 text-end text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                  {tCols('conv')}
                </th>
                <th className="px-4 py-2.5 text-end text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                  {tCols('commission')}
                </th>
              </tr>
            </thead>
            <tbody>
              {agLoad ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground text-sm">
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
                  <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground text-sm">
                    {tAnalytics('leaderboard.noData')}
                  </td>
                </tr>
              ) : (
                agents.map((a, i) => (
                  <tr
                    key={a.agentId}
                    className={`border-t border-border ${i === 0 ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : 'hover:bg-muted/30'}`}
                  >
                    <td className="px-4 py-3 text-start text-muted-foreground tabular-nums">
                      {i === 0 ? <span aria-label={formatNumber(1)}>🥇</span> : formatNumber(i + 1)}
                    </td>
                    <td className="px-4 py-3 text-start font-medium whitespace-nowrap">{a.name}</td>
                    <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">{formatNumber(a.leads)}</td>
                    <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">{formatNumber(a.viewings)}</td>
                    <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">{formatNumber(a.deals)}</td>
                    <td className="px-4 py-3 text-end font-medium tabular-nums">{formatAmount(a.revenue)}</td>
                    <td className="px-4 py-3 text-end">
                      <span
                        className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                          a.conversionRate >= 20
                            ? 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {formatPercent(a.conversionRate, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">{formatAmount(a.commission)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
