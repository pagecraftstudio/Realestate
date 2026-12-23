'use client'

import { useTranslations } from 'next-intl'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { useLeadSources, type DateRange } from '@/lib/hooks/use-analytics'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { SectionHeader } from '@/components/ui/section-header'

const COLORS = [
  'hsl(231,54%,50%)',
  'hsl(195,80%,48%)',
  'hsl(160,60%,42%)',
  'hsl(38,90%,52%)',
  'hsl(340,72%,52%)',
  'hsl(270,54%,54%)',
  'hsl(20,80%,52%)',
]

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

export function LeadSourcesWidget({ range }: { range: DateRange }) {
  const tCharts = useTranslations('dashboard.charts')
  const tSources = useTranslations('leads.sources')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { dir, formatNumber, formatPercent } = useFormatters()
  const { data, isLoading, isError, refetch } = useLeadSources({ from: range.from, to: range.to })
  const sources = data ?? []
  const total   = sources.reduce((s, d) => s + d.count, 0)

  function getSourceLabel(source?: string | null) {
    if (!source) return tCommon('unknown')
    const key = source.toUpperCase()
    if (KNOWN_LEAD_SOURCES.has(key)) return tSources(key as never)
    return source.toLowerCase().replace(/_/g, ' ')
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <SectionHeader
        title={tCharts('sourcesTitle')}
        subtitle={tCharts('sourcesTotal', { count: formatNumber(total) })}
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
      ) : sources.length === 0 ? (
        <div className="h-48 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">{tCharts('sourcesNoData')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div dir="ltr" role="img" aria-label={tCharts('sourcesChartAria')}>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie
                  data={sources}
                  dataKey="percentage"
                  nameKey="source"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {sources.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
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
                          {tCharts('sourcesTooltip', {
                            count:   formatNumber(d.payload?.count ?? 0),
                            percent: formatPercent(d.value ?? 0),
                          })}
                        </p>
                      </div>
                    )
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="space-y-1.5">
            {sources.slice(0, 6).map((s, i) => (
              <div key={s.source} className="flex items-center gap-2">
                <div
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: COLORS[i % COLORS.length] }}
                />
                <span className="text-xs text-muted-foreground flex-1 truncate text-start">
                  {getSourceLabel(s.source)}
                </span>
                <span className="text-xs font-medium text-foreground tabular-nums">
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
