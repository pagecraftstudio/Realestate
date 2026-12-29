'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { TrendingUp } from 'lucide-react'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { useDeals, type DealsFilter } from '@/lib/hooks/use-deals'
import {
  PIPELINE_STAGES,
  getPipelineStageBadgeClass,
  getPipelineStageLabel,
  type PipelineStage,
} from '@/lib/contracts/pipeline-stages'
import {
  DEAL_STATUSES,
  getDealStatusBadgeClass,
  getDealStatusLabel,
  type DealStatus,
} from '@/lib/contracts/deal-statuses'
import { badgeStyles } from '@/components/ui/badge'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { cn } from '@/lib/utils'

interface DealsTableProps {
  initialFilter?: DealsFilter
}

export function DealsTable({ initialFilter = {} }: DealsTableProps) {
  const t = useTranslations('deals')
  const tUnits = useTranslations('units')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { locale, formatAmount } = useFormatters()
  const [filter, setFilter] = useState<DealsFilter>({ page: 1, limit: 20, ...initialFilter })
  const { data, isLoading, isError, refetch } = useDeals(filter)

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground"
          onChange={e =>
            setFilter(f => ({
              ...f,
              pipelineStage: (e.target.value || undefined) as PipelineStage | undefined,
              page: 1,
            }))
          }
        >
          <option value="">{t('allStages')}</option>
          {PIPELINE_STAGES.map(s => (
            <option key={s} value={s}>{getPipelineStageLabel(s, locale)}</option>
          ))}
        </select>
        <select
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground"
          onChange={e =>
            setFilter(f => ({
              ...f,
              status: (e.target.value || undefined) as DealStatus | undefined,
              page: 1,
            }))
          }
        >
          <option value="">{t('allStatuses')}</option>
          {DEAL_STATUSES.map(s => (
            <option key={s} value={s}>{getDealStatusLabel(s, locale)}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder={t('searchPlaceholder')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground w-48"
          onChange={e => setFilter(f => ({ ...f, search: e.target.value || undefined, page: 1 }))}
        />
      </div>

      {isLoading ? (
        <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
          {tCommon('loading')}
        </div>
      ) : isError ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <span>{tErrors('loadFailed')}</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-md border border-destructive/30 px-3 py-1 text-xs font-medium hover:bg-destructive/10"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : !data?.data.length ? (
        <EmptyState
          icon={<TrendingUp className="h-8 w-8" />}
          title={t('noDeals')}
          description={t('noDealsDesc')}
        />
      ) : (
        <div className="relative overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                {[
                  t('dealNumber'),
                  t('customer'),
                  t('unit'),
                  t('value'),
                  t('stage'),
                  t('status'),
                  t('agent'),
                ].map(h => (
                  <th key={h} className="px-4 py-3 text-start text-xs font-medium text-muted-foreground whitespace-nowrap">
                    {h}
                  </th>
                ))}
                <th className="px-4 py-3 text-end text-xs font-medium text-muted-foreground whitespace-nowrap">
                  <span className="sr-only">{tCommon('actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.data.map(deal => (
                <tr key={deal.id} className="hover:bg-muted/40 transition-colors">
                  <td dir="ltr" className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {(deal as typeof deal & { dealNumber?: string }).dealNumber ?? deal.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">
                    {deal.customer.fullName}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {tUnits('unitTitle', { number: deal.unit.unitNumber })}
                    <span className="text-muted-foreground/80 text-xs ms-1">· {deal.unit.project.name}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-foreground tabular-nums">
                    {formatAmount(deal.netSaleValue)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn(badgeStyles({ tone: 'neutral' }), getPipelineStageBadgeClass(deal.pipelineStage))}>
                      {getPipelineStageLabel(deal.pipelineStage, locale)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn(badgeStyles({ tone: 'neutral' }), getDealStatusBadgeClass(deal.status))}>
                      {getDealStatusLabel(deal.status, locale)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {deal.agent && <AgentAvatar agent={deal.agent} size="sm" />}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <Link
                      href={`/deals/${deal.id}`}
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
                    >
                      {t('view')} <span className="inline-block rtl:rotate-180">→</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && (
        <Pagination
          page={filter.page ?? 1}
          pages={data.meta.pages}
          total={data.meta.total}
          onChange={p => setFilter(f => ({ ...f, page: p }))}
        />
      )}
    </div>
  )
}
