'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus, Users } from 'lucide-react'
import { useLeads, useLeadStats, type LeadsFilter } from '@/lib/hooks/use-leads'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { LeadsFilters } from '@/components/modules/leads/leads-filters'
import { LeadsTable } from '@/components/modules/leads/leads-table'
import { LeadFormDialog } from '@/components/modules/leads/lead-form-dialog'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { DataTableSkeleton, LoadErrorBanner } from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'

const KNOWN_STATUSES = new Set([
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

export function LeadsClient() {
  const t = useTranslations('leads')
  const { formatNumber } = useFormatters()

  const [filter, setFilter] = useState<LeadsFilter>({ page: 1, limit: 20, isArchived: false })
  const [showCreate, setShowCreate] = useState(false)

  const { data, isLoading, isError, refetch } = useLeads(filter)
  const { data: stats } = useLeadStats()

  const leads = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('title')}
        description={
          stats
            ? t('subtitleStats', {
                total: formatNumber(stats.total),
                overdue: formatNumber(stats.overdue),
              })
            : undefined
        }
        actions={
          <Button type="button" onClick={() => setShowCreate(true)} className="whitespace-nowrap shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('newLead')}
          </Button>
        }
      />

      {/* Interactive status filter controls */}
      {stats?.byStatus && (
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(stats.byStatus).map(([status, count]) => {
            const label = KNOWN_STATUSES.has(status)
              ? t(`statuses.${status}`)
              : status.replace(/_/g, ' ')
            const active = filter.status === status
            return (
              <button
                type="button"
                key={status}
                aria-pressed={active}
                onClick={() =>
                  setFilter((f) => ({
                    ...f,
                    status: active ? undefined : status,
                    page: 1,
                  }))
                }
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors tabular-nums ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-surface text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {label} ({formatNumber(count)})
              </button>
            )
          })}
        </div>
      )}

      {/* Filters */}
      <LeadsFilters filter={filter} onChange={setFilter} />

      {/* Error */}
      {isError && <LoadErrorBanner onRetry={() => void refetch()} />}

      {/* Table */}
      {isLoading ? (
        <DataTableSkeleton rows={8} />
      ) : !isError && leads.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('noLeads')}
          description={t('noLeadsDesc')}
          action={
            <Button type="button" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('newLead')}
            </Button>
          }
        />
      ) : (
        <LeadsTable leads={leads} />
      )}

      {/* Pagination */}
      {meta && meta.pages > 1 && (
        <Pagination
          page={meta.page}
          pages={meta.pages}
          total={meta.total}
          limit={meta.limit}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}

      {/* Create dialog */}
      <LeadFormDialog open={showCreate} onOpenChange={setShowCreate} />
    </div>
  )
}
