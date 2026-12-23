'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { BarChart2, TrendingUp, Users2, Target } from 'lucide-react'
import {
  BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import {
  useRevenueChart, useLeadSources, useAgentPerformance, useSalesFunnel,
  last30Days, last90Days, thisYear,
} from '@/lib/hooks/use-analytics'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { initials } from '@/lib/utils'

const SOURCE_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#14b8a6']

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

// ─── Revenue chart ────────────────────────────────────────────────────────────

function RevenueChart({ from, to }: { from: string; to: string }) {
  const tReports = useTranslations('reports')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { dir, formatAmount, formatNumber, formatChartPeriod } = useFormatters()
  const { data, isLoading, isError, refetch } = useRevenueChart({ from, to })

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-card p-5">
      <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-indigo-500" aria-hidden="true" />
        {tReports('revenue')}
      </h3>
      {isLoading ? (
        <div className="h-48 flex items-center justify-center text-zinc-400 text-sm">
          {tCommon('loading')}
        </div>
      ) : isError ? (
        <div className="h-48 flex flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : !data?.series.length ? (
        <div className="h-48 flex items-center justify-center text-zinc-400 text-sm">
          {tReports('noData')}
        </div>
      ) : (
        <div dir="ltr" role="img" aria-label={tReports('revenueChartAria')}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.series}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,100,100,0.1)" />
              <XAxis
                dataKey="period"
                tickFormatter={(v) => formatChartPeriod(v)}
                tick={{ fontSize: 11 }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatNumber(v, { compact: true, maximumFractionDigits: 1 })}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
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
                        {tReports('revenueSeriesLabel')}: {formatAmount(payload[0]?.value ?? 0)}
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
    </div>
  )
}

// ─── Leads by source ──────────────────────────────────────────────────────────

function LeadSourcesChart({ from, to }: { from: string; to: string }) {
  const tReports = useTranslations('reports')
  const tSources = useTranslations('leads.sources')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { dir, formatNumber, formatPercent } = useFormatters()
  const { data, isLoading, isError, refetch } = useLeadSources({ from, to })

  function getSourceLabel(source?: string | null) {
    if (!source) return tCommon('unknown')
    const key = source.toUpperCase()
    if (KNOWN_LEAD_SOURCES.has(key)) return tSources(key as never)
    return source.toLowerCase().replace(/_/g, ' ')
  }

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-card p-5">
      <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
        <Target className="h-4 w-4 text-indigo-500" aria-hidden="true" />
        {tReports('sources')}
      </h3>
      {isLoading ? (
        <div className="h-48 flex items-center justify-center text-zinc-400 text-sm">
          {tCommon('loading')}
        </div>
      ) : isError ? (
        <div className="h-48 flex flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : !data?.length ? (
        <div className="h-48 flex items-center justify-center text-zinc-400 text-sm">
          {tReports('noData')}
        </div>
      ) : (
        <div className="space-y-3">
          <div dir="ltr" role="img" aria-label={tReports('sourcesChartAria')}>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="source"
                  cx="50%"
                  cy="50%"
                  outerRadius={76}
                  label={({ source, percentage }: { source: string; percentage: number }) =>
                    `${getSourceLabel(source)} ${formatPercent(percentage)}`
                  }
                  labelLine={false}
                >
                  {data.map((_, i) => (
                    <Cell key={i} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]!} />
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
                          {tReports('leadsLabel')}: {formatNumber(d.value ?? 0)} ({formatPercent(d.payload?.percentage ?? 0)})
                        </p>
                      </div>
                    )
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
            {data.map((s, i) => (
              <div key={s.source} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: SOURCE_COLORS[i % SOURCE_COLORS.length]! }}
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
    </div>
  )
}

// ─── Conversion funnel ────────────────────────────────────────────────────────

function ConversionFunnel({ from, to }: { from: string; to: string }) {
  const tReports = useTranslations('reports')
  const tStatuses = useTranslations('leads.statuses')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { formatNumber, formatPercent } = useFormatters()
  const { data, isLoading, isError, refetch } = useSalesFunnel({ from, to })

  function getStageLabel(stage: string) {
    if (FUNNEL_STATUSES.has(stage)) return tStatuses(stage as never)
    return stage.replace(/_/g, ' ')
  }

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-card p-5">
      <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
        <BarChart2 className="h-4 w-4 text-indigo-500" aria-hidden="true" />
        {tReports('funnel')}
      </h3>
      {isLoading ? (
        <div className="h-48 flex items-center justify-center text-zinc-400 text-sm">
          {tCommon('loading')}
        </div>
      ) : isError ? (
        <div className="h-48 flex flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : !data?.funnel.length ? (
        <div className="h-48 flex items-center justify-center text-zinc-400 text-sm">
          {tReports('noData')}
        </div>
      ) : (
        <div className="space-y-2">
          {data.funnel.map((stage, i) => {
            const maxCount = data.funnel[0]?.count ?? 1
            const width = Math.max(10, maxCount > 0 ? (stage.count / maxCount) * 100 : 10)
            return (
              <div key={stage.stage} className="flex items-center gap-3">
                <span className="text-xs text-zinc-500 dark:text-zinc-400 w-36 shrink-0 text-end truncate">
                  {getStageLabel(stage.stage)}
                </span>
                <div className="flex-1 bg-zinc-100 dark:bg-zinc-800 rounded-full h-5 overflow-hidden">
                  <div
                    className="h-full rounded-full flex items-center justify-end pe-2 text-[10px] font-medium text-white tabular-nums"
                    style={{ width: `${width}%`, background: `hsl(${240 - i * 20}, 70%, 55%)` }}
                  >
                    {formatNumber(stage.count)}
                  </div>
                </div>
                {stage.conversionFromPrev !== null && (
                  <span className="text-xs text-zinc-400 w-12 shrink-0 text-end tabular-nums">
                    {formatPercent(stage.conversionFromPrev)}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Agent performance table ──────────────────────────────────────────────────

function AgentTable({ from, to }: { from: string; to: string }) {
  const tReports = useTranslations('reports')
  const tCols = useTranslations('reports.cols')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { formatAmount, formatNumber, formatPercent } = useFormatters()
  const { data, isLoading, isError, refetch } = useAgentPerformance({ from, to })

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-card p-5">
      <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
        <Users2 className="h-4 w-4 text-indigo-500" aria-hidden="true" />
        {tReports('agents')}
      </h3>
      {isLoading ? (
        <div className="h-32 flex items-center justify-center text-zinc-400 text-sm">
          {tCommon('loading')}
        </div>
      ) : isError ? (
        <div className="h-32 flex flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : !data?.length ? (
        <div className="h-32 flex items-center justify-center text-zinc-400 text-sm">
          {tReports('noData')}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="px-3 py-2 text-start text-xs font-medium text-zinc-500 whitespace-nowrap">
                  {tCols('agent')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-zinc-500 whitespace-nowrap">
                  {tCols('leads')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-zinc-500 whitespace-nowrap">
                  {tCols('viewings')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-zinc-500 whitespace-nowrap">
                  {tCols('offers')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-zinc-500 whitespace-nowrap">
                  {tCols('deals')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-zinc-500 whitespace-nowrap">
                  {tCols('revenue')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-zinc-500 whitespace-nowrap">
                  {tCols('conv')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-zinc-500 whitespace-nowrap">
                  {tCols('commission')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data.map((a) => (
                <tr key={a.agentId} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                  <td className="px-3 py-2 text-start">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-xs font-semibold text-indigo-700 dark:text-indigo-300 shrink-0">
                        {initials(...(a.name.split(' ') as [string?, string?]))}
                      </div>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 text-xs whitespace-nowrap">
                        {a.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-end text-zinc-600 dark:text-zinc-300 tabular-nums">
                    {formatNumber(a.leads)}
                  </td>
                  <td className="px-3 py-2 text-end text-zinc-600 dark:text-zinc-300 tabular-nums">
                    {formatNumber(a.viewings)}
                  </td>
                  <td className="px-3 py-2 text-end text-zinc-600 dark:text-zinc-300 tabular-nums">
                    {formatNumber(a.offers)}
                  </td>
                  <td className="px-3 py-2 text-end text-zinc-600 dark:text-zinc-300 tabular-nums">
                    {formatNumber(a.deals)}
                  </td>
                  <td className="px-3 py-2 text-end font-medium text-zinc-800 dark:text-zinc-200 whitespace-nowrap tabular-nums">
                    {formatAmount(a.revenue)}
                  </td>
                  <td className="px-3 py-2 text-end">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        a.conversionRate >= 20
                          ? 'text-emerald-600'
                          : a.conversionRate >= 10
                            ? 'text-amber-600'
                            : 'text-red-500'
                      }`}
                    >
                      {formatPercent(a.conversionRate, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-end text-zinc-600 dark:text-zinc-300 whitespace-nowrap tabular-nums">
                    {formatAmount(a.commission)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const DATE_RANGES = [
  { key: 'last30', value: 'last30', range: last30Days },
  { key: 'last90', value: 'last90', range: last90Days },
  { key: 'thisYear', value: 'year', range: thisYear },
] as const

export function ReportsClient() {
  const tReports = useTranslations('reports')
  const tA11y = useTranslations('accessibility')
  const [rangeKey, setRangeKey] = useState<'last30' | 'last90' | 'year'>('last30')
  const { from, to } = DATE_RANGES.find((r) => r.value === rangeKey)!.range()

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight flex items-center gap-2">
            <BarChart2 className="h-6 w-6 text-indigo-500" aria-hidden="true" />
            {tReports('title')}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{tReports('subtitle')}</p>
        </div>
        <div
          role="group"
          aria-label={tA11y('changeRange')}
          className="flex rounded-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden text-sm"
        >
          {DATE_RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={rangeKey === r.value}
              onClick={() => setRangeKey(r.value)}
              className={`px-3 py-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                rangeKey === r.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700'
              }`}
            >
              {tReports(r.key)}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RevenueChart from={from} to={to} />
        <LeadSourcesChart from={from} to={to} />
        <ConversionFunnel from={from} to={to} />
        <AgentTable from={from} to={to} />
      </div>
    </div>
  )
}
