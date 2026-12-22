'use client'
import Link from 'next/link'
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
import { badgeStyles } from '@/components/ui/badge'
import { formatAmount } from '@/lib/currency'
import { cn } from '@/lib/utils'
import { useState } from 'react'

const STATUS_COLORS: Record<string, string> = {
  ACTIVE:         'border-info/30 bg-info/10 text-info',
  COMPLETED:      'border-success/30 bg-success/10 text-success',
  CANCELLED:      'border-destructive/30 bg-destructive/10 text-destructive',
  ON_HOLD:        'border-warning/30 bg-warning/10 text-warning',
  DRAFT:          'border-border bg-muted text-muted-foreground',
  RESERVED:       'border-info/30 bg-info/10 text-info',
  CONTRACTED:     'border-primary/25 bg-primary/10 text-primary',
  PARTIALLY_PAID: 'border-warning/30 bg-warning/10 text-warning',
}

interface DealsTableProps {
  initialFilter?: DealsFilter
}

export function DealsTable({ initialFilter = {} }: DealsTableProps) {
  const [filter, setFilter] = useState<DealsFilter>({ page: 1, limit: 20, ...initialFilter })
  const { data, isLoading } = useDeals(filter)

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
          <option value="">All Stages</option>
          {PIPELINE_STAGES.map(s => (
            <option key={s} value={s}>{getPipelineStageLabel(s)}</option>
          ))}
        </select>
        <select
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground"
          onChange={e => setFilter(f => ({ ...f, status: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {['ACTIVE', 'COMPLETED', 'CANCELLED', 'ON_HOLD'].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Search customer…"
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground w-48"
          onChange={e => setFilter(f => ({ ...f, search: e.target.value || undefined, page: 1 }))}
        />
      </div>

      {isLoading ? (
        <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">Loading…</div>
      ) : !data?.data.length ? (
        <EmptyState icon={<TrendingUp className="h-8 w-8" />} title="No deals" description="Deals are created from customer reservations." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                {['Deal #', 'Customer', 'Unit', 'Value', 'Stage', 'Status', 'Agent', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-start text-xs font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.data.map(deal => (
                <tr key={deal.id} className="hover:bg-muted/40 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {(deal as typeof deal & { dealNumber?: string }).dealNumber ?? deal.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">
                    {deal.customer.fullName}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    Unit {deal.unit.unitNumber}
                    <span className="text-muted-foreground/80 text-xs ms-1">· {deal.unit.project.name}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-foreground tabular-nums">
                    {formatAmount(deal.dealValue)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn(badgeStyles({ tone: 'neutral' }), getPipelineStageBadgeClass(deal.pipelineStage))}>
                      {getPipelineStageLabel(deal.pipelineStage)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn(badgeStyles({ tone: 'neutral' }), STATUS_COLORS[deal.status])}>
                      {deal.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {deal.agent && <AgentAvatar agent={deal.agent} size="sm" />}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <Link
                      href={`/deals/${deal.id}`}
                      className="text-xs text-accent hover:underline font-medium"
                    >
                      View →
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
