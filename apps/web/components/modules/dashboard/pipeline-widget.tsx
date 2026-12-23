'use client'

import { useTranslations } from 'next-intl'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { usePipelineSummary } from '@/lib/hooks/use-analytics'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { SectionHeader } from '@/components/ui/section-header'
import { getPipelineStageLabel } from '@/lib/contracts/pipeline-stages'

export function PipelineWidget() {
  const tCharts = useTranslations('dashboard.charts')
  const tErrors = useTranslations('errors')
  const tCommon = useTranslations('common')
  const { locale, dir, formatAmount, formatNumber } = useFormatters()
  const { data, isLoading, isError, refetch } = usePipelineSummary()
  const stages = (data ?? []).filter((s) => s.dealCount > 0)

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <SectionHeader title={tCharts('pipelineTitle')} subtitle={tCharts('pipelineSubtitle')} />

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
      ) : stages.length === 0 ? (
        <div className="h-48 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">{tCharts('pipelineNoData')}</p>
        </div>
      ) : (
        <div dir="ltr" role="img" aria-label={tCharts('pipelineChartAria')}>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={stages} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="stage"
                tickFormatter={(v) => getPipelineStageLabel(v, locale)}
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatNumber(v, { compact: true, maximumFractionDigits: 1 })}
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
                width={44}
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
                        {tCharts('pipelineDealsCount', {
                          count: formatNumber(payload[0]?.payload?.dealCount ?? 0),
                        })}
                      </p>
                      <p className="text-foreground text-xs font-medium tabular-nums">
                        {formatAmount(payload[0]?.value ?? 0)}
                      </p>
                    </div>
                  )
                }}
              />
              <Bar
                dataKey="totalValue"
                fill="hsl(var(--accent))"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
