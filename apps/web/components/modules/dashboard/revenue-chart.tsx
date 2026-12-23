'use client'

import { useTranslations } from 'next-intl'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useRevenueChart, type DateRange } from '@/lib/hooks/use-analytics'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { SectionHeader } from '@/components/ui/section-header'

export function RevenueChart({ range }: { range: DateRange }) {
  const tCharts = useTranslations('dashboard.charts')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { dir, formatAmount, formatNumber, formatChartPeriod } = useFormatters()
  const { data, isLoading, isError, refetch } = useRevenueChart({
    from: range.from,
    to:   range.to,
    granularity: 'month',
  })

  const series = data?.series ?? []
  const total  = series.reduce((s, p) => s + p.revenue, 0)

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <SectionHeader
        title={tCharts('revenueTitle')}
        subtitle={isLoading ? tCommon('loading') : formatAmount(total)}
      />

      {isLoading ? (
        <div className="h-48 bg-muted animate-pulse rounded" />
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
      ) : series.length === 0 ? (
        <div className="h-48 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">{tCharts('revenueNoData')}</p>
        </div>
      ) : (
        <div dir="ltr" role="img" aria-label={tCharts('revenueChartAria')}>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={series} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="hsl(231,54%,50%)" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="hsl(231,54%,50%)" stopOpacity={0} />
                </linearGradient>
              </defs>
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
                      className="rounded-lg bg-popover border border-border px-3 py-2 shadow-lg text-sm text-start"
                    >
                      <p className="text-muted-foreground text-xs mb-1">
                        {formatChartPeriod(label)}
                      </p>
                      <p className="font-semibold text-foreground tabular-nums">
                        {formatAmount(payload[0]?.value ?? 0)}
                      </p>
                    </div>
                  )
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="hsl(231,54%,50%)"
                strokeWidth={2}
                fill="url(#revGrad)"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
