'use client'

import { useTranslations } from 'next-intl'
import { useSalesFunnel, type DateRange } from '@/lib/hooks/use-analytics'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { SectionHeader } from '@/components/ui/section-header'
import { cn } from '@/lib/utils'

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

export function SalesFunnelWidget({ range }: { range: DateRange }) {
  const tCharts = useTranslations('dashboard.charts')
  const tStatuses = useTranslations('leads.statuses')
  const tErrors = useTranslations('errors')
  const tCommon = useTranslations('common')
  const { formatNumber, formatPercent } = useFormatters()
  const { data, isLoading, isError, refetch } = useSalesFunnel({ from: range.from, to: range.to })

  const funnel = data?.funnel ?? []
  const max    = Math.max(...funnel.map((s) => s.count), 1)

  function getStageLabel(stage: string) {
    if (FUNNEL_STATUSES.has(stage)) return tStatuses(stage as never)
    return stage.replace(/_/g, ' ')
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <SectionHeader title={tCharts('funnelTitle')} subtitle={tCharts('funnelSubtitle')} />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 bg-muted animate-pulse rounded" />
          ))}
        </div>
      ) : isError ? (
        <div className="h-40 flex flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : funnel.length === 0 ? (
        <div className="h-40 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">{tCharts('funnelNoData')}</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {funnel.map((stage) => {
            const pct = max > 0 ? (stage.count / max) * 100 : 0
            return (
              <div key={stage.stage} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-32 shrink-0 truncate text-start">
                  {getStageLabel(stage.stage)}
                </span>
                <div className="flex-1 h-6 bg-muted rounded overflow-hidden">
                  <div
                    className="h-full bg-indigo-600/80 rounded transition-all duration-500 flex items-center px-2"
                    style={{ width: `${Math.max(pct, 2)}%` }}
                  >
                    {stage.count > 0 && (
                      <span className="text-[11px] text-white font-medium tabular-nums">
                        {formatNumber(stage.count)}
                      </span>
                    )}
                  </div>
                </div>
                {stage.conversionFromPrev !== null && (
                  <span className={cn(
                    'text-[11px] w-12 text-end shrink-0 tabular-nums',
                    stage.conversionFromPrev >= 50
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-amber-600 dark:text-amber-400',
                  )}>
                    {formatPercent(stage.conversionFromPrev)}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* KPI row */}
      {data?.kpis && (
        <div className="pt-3 border-t border-border grid grid-cols-3 gap-2">
          {[
            { label: tCharts('funnelLeadToQualified'), value: data.kpis.leadToQualified },
            { label: tCharts('funnelViewingToOffer'),  value: data.kpis.viewingToOffer },
            { label: tCharts('funnelOfferToClose'),    value: data.kpis.reservationToClose },
          ].map((k) => (
            <div key={k.label} className="text-center">
              <p className="text-xs font-semibold text-foreground tabular-nums">{formatPercent(k.value)}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{k.label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
