'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { BarChart2, TrendingUp, Users2, Target, Download, LineChart as LineChartIcon } from 'lucide-react'
import {
  BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import {
  useRevenueChart, useLeadSources, useAgentPerformance, useSalesFunnel,
  last30Days, type DateRange,
} from '@/lib/hooks/use-analytics'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { downloadCsv } from '@/lib/csv'
import { PageHeader } from '@/components/shared/page-header'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { DateRangeTabs } from '@/components/ui/date-range-tabs'
import { Button } from '@/components/ui/button'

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

function ExportButton({ onClick, disabled, label }: { onClick: () => void; disabled: boolean; label: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={disabled}
      onClick={onClick}
      className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
    >
      <Download className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </Button>
  )
}

// ─── Revenue chart ────────────────────────────────────────────────────────────

function RevenueChart({ from, to }: { from: string; to: string }) {
  const tReports = useTranslations('reports')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { dir, formatAmount, formatNumber, formatChartPeriod } = useFormatters()
  const { data, isLoading, isError, refetch } = useRevenueChart({ from, to })
  const series = data?.series ?? []

  function handleExport() {
    downloadCsv(`revenue-report-${from.slice(0, 10)}-to-${to.slice(0, 10)}.csv`, series, [
      { header: tReports('csvPeriod'), value: (row) => row.period },
      { header: tReports('revenueSeriesLabel'), value: (row) => row.revenue },
    ])
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <TrendingUp className="h-4 w-4 text-accent" aria-hidden="true" />
          {tReports('revenue')}
        </h3>
        <ExportButton
          label={tReports('exportCsv')}
          disabled={!series.length}
          onClick={handleExport}
        />
      </div>
      {isLoading ? (
        <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
          {tCommon('loading')}
        </div>
      ) : isError ? (
        <div className="flex h-48 flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : !series.length ? (
        <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
          {tReports('noData')}
        </div>
      ) : (
        <div dir="ltr" role="img" aria-label={tReports('revenueChartAria')}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={series}>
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
                      className="rounded-lg border border-border bg-popover px-3 py-2 text-start text-sm shadow-lg"
                    >
                      <p className="mb-1 text-xs text-muted-foreground">{formatChartPeriod(label)}</p>
                      <p className="font-semibold text-foreground tabular-nums">
                        {tReports('revenueSeriesLabel')}: {formatAmount(payload[0]?.value ?? 0)}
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
  const rows = data ?? []

  function getSourceLabel(source?: string | null) {
    if (!source) return tCommon('unknown')
    const key = source.toUpperCase()
    if (KNOWN_LEAD_SOURCES.has(key)) return tSources(key as never)
    return source.toLowerCase().replace(/_/g, ' ')
  }

  function handleExport() {
    downloadCsv(`lead-sources-report-${from.slice(0, 10)}-to-${to.slice(0, 10)}.csv`, rows, [
      { header: tReports('sources'), value: (row) => getSourceLabel(row.source) },
      { header: tReports('leadsLabel'), value: (row) => row.count },
      { header: tReports('csvShare'), value: (row) => `${row.percentage}%` },
    ])
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Target className="h-4 w-4 text-accent" aria-hidden="true" />
          {tReports('sources')}
        </h3>
        <ExportButton
          label={tReports('exportCsv')}
          disabled={!rows.length}
          onClick={handleExport}
        />
      </div>
      {isLoading ? (
        <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
          {tCommon('loading')}
        </div>
      ) : isError ? (
        <div className="flex h-48 flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : !rows.length ? (
        <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
          {tReports('noData')}
        </div>
      ) : (
        <div className="space-y-3">
          <div dir="ltr" role="img" aria-label={tReports('sourcesChartAria')}>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="count"
                  nameKey="source"
                  cx="50%"
                  cy="50%"
                  outerRadius={76}
                  strokeWidth={0}
                  label={({ source, percentage }: { source: string; percentage: number }) =>
                    `${getSourceLabel(source)} ${formatPercent(percentage)}`
                  }
                  labelLine={false}
                >
                  {rows.map((_, i) => (
                    <Cell key={i} fill={ABLAJ_PALETTE[i % ABLAJ_PALETTE.length]!} />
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
            {rows.map((s, i) => (
              <div key={s.source} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: ABLAJ_PALETTE[i % ABLAJ_PALETTE.length]! }}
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
  const funnel = data?.funnel ?? []

  function getStageLabel(stage: string) {
    if (FUNNEL_STATUSES.has(stage)) return tStatuses(stage as never)
    return stage.replace(/_/g, ' ')
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
        <BarChart2 className="h-4 w-4 text-accent" aria-hidden="true" />
        {tReports('funnel')}
      </h3>
      {isLoading ? (
        <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
          {tCommon('loading')}
        </div>
      ) : isError ? (
        <div className="flex h-48 flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : !funnel.length ? (
        <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
          {tReports('noData')}
        </div>
      ) : (
        <div className="space-y-2.5">
          {funnel.map((stage, i) => {
            const maxCount = funnel[0]?.count ?? 1
            const width = Math.max(10, maxCount > 0 ? (stage.count / maxCount) * 100 : 10)
            const barColor = ABLAJ_PALETTE[i % ABLAJ_PALETTE.length]!
            const isLightBar = barColor === '#C4B1D3' || barColor === '#EADBCB'
            return (
              <div key={stage.stage} className="flex items-center gap-3">
                <span className="w-36 shrink-0 truncate text-end text-xs text-muted-foreground">
                  {getStageLabel(stage.stage)}
                </span>
                <div className="h-5 flex-1 overflow-hidden rounded bg-muted">
                  <div
                    className={`flex h-full items-center justify-end rounded pe-2 text-[10px] font-medium tabular-nums ${
                      isLightBar ? 'text-foreground' : 'text-primary-foreground'
                    }`}
                    style={{ width: `${width}%`, backgroundColor: barColor }}
                  >
                    {formatNumber(stage.count)}
                  </div>
                </div>
                {stage.conversionFromPrev !== null && (
                  <span className="w-12 shrink-0 text-end text-xs text-muted-foreground tabular-nums">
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
  const rows = data ?? []

  function handleExport() {
    downloadCsv(`agent-performance-${from.slice(0, 10)}-to-${to.slice(0, 10)}.csv`, rows, [
      { header: tCols('agent'), value: (a) => a.name },
      { header: tCols('leads'), value: (a) => a.leads },
      { header: tCols('viewings'), value: (a) => a.viewings },
      { header: tCols('offers'), value: (a) => a.offers },
      { header: tCols('deals'), value: (a) => a.deals },
      { header: tCols('revenue'), value: (a) => a.revenue },
      { header: tCols('conv'), value: (a) => `${a.conversionRate}%` },
      { header: tCols('commission'), value: (a) => a.commission },
    ])
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Users2 className="h-4 w-4 text-accent" aria-hidden="true" />
          {tReports('agents')}
        </h3>
        <ExportButton
          label={tReports('exportCsv')}
          disabled={!rows.length}
          onClick={handleExport}
        />
      </div>
      {isLoading ? (
        <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
          {tCommon('loading')}
        </div>
      ) : isError ? (
        <div className="flex h-32 flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : !rows.length ? (
        <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
          {tReports('noData')}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-start text-xs font-medium text-muted-foreground whitespace-nowrap">
                  {tCols('agent')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-muted-foreground whitespace-nowrap">
                  {tCols('leads')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-muted-foreground whitespace-nowrap">
                  {tCols('viewings')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-muted-foreground whitespace-nowrap">
                  {tCols('offers')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-muted-foreground whitespace-nowrap">
                  {tCols('deals')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-muted-foreground whitespace-nowrap">
                  {tCols('revenue')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-muted-foreground whitespace-nowrap">
                  {tCols('conv')}
                </th>
                <th className="px-3 py-2 text-end text-xs font-medium text-muted-foreground whitespace-nowrap">
                  {tCols('commission')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((a) => (
                <tr key={a.agentId} className="transition-colors hover:bg-muted/40">
                  <td className="px-3 py-2.5 text-start whitespace-nowrap">
                    <AgentAvatar
                      agent={{
                        id: a.agentId,
                        profile: { firstName: a.name, lastName: null, avatarUrl: null },
                      }}
                      size="sm"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-end text-muted-foreground tabular-nums">
                    {formatNumber(a.leads)}
                  </td>
                  <td className="px-3 py-2.5 text-end text-muted-foreground tabular-nums">
                    {formatNumber(a.viewings)}
                  </td>
                  <td className="px-3 py-2.5 text-end text-muted-foreground tabular-nums">
                    {formatNumber(a.offers)}
                  </td>
                  <td className="px-3 py-2.5 text-end text-muted-foreground tabular-nums">
                    {formatNumber(a.deals)}
                  </td>
                  <td className="px-3 py-2.5 text-end font-medium text-foreground whitespace-nowrap tabular-nums">
                    {formatAmount(a.revenue)}
                  </td>
                  <td className="px-3 py-2.5 text-end">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        a.conversionRate >= 20
                          ? 'text-success'
                          : a.conversionRate >= 10
                            ? 'text-warning'
                            : 'text-destructive'
                      }`}
                    >
                      {formatPercent(a.conversionRate, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-end text-muted-foreground whitespace-nowrap tabular-nums">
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

export function ReportsClient() {
  const tReports = useTranslations('reports')
  const [range, setRange] = useState<DateRange>(last30Days())

  return (
    <div className="space-y-5">
      <PageHeader
        title={tReports('title')}
        description={tReports('subtitle')}
        className="mb-0"
        actions={
          <>
            <DateRangeTabs value={range} onChange={setRange} />
            <Button variant="outline" size="sm" asChild>
              <Link href="/analytics">
                <LineChartIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {tReports('openAnalytics')}
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <RevenueChart from={range.from} to={range.to} />
        <LeadSourcesChart from={range.from} to={range.to} />
        <ConversionFunnel from={range.from} to={range.to} />
        <AgentTable from={range.from} to={range.to} />
      </div>
    </div>
  )
}
