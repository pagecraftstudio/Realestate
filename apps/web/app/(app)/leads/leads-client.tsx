'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle, Plus, Users } from 'lucide-react'
import { useLeads, useLeadStats, type LeadsFilter } from '@/lib/hooks/use-leads'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { LeadsFilters } from '@/components/modules/leads/leads-filters'
import { LeadsTable } from '@/components/modules/leads/leads-table'
import { LeadFormDialog } from '@/components/modules/leads/lead-form-dialog'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'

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
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { formatNumber } = useFormatters()

  const [filter, setFilter] = useState<LeadsFilter>({ page: 1, limit: 20, isArchived: false })
  const [showCreate, setShowCreate] = useState(false)

  const { data, isLoading, isError, refetch } = useLeads(filter)
  const { data: stats } = useLeadStats()

  const leads = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">{t('title')}</h1>
          {stats && (
            <p className="text-sm text-muted-foreground mt-0.5 tabular-nums">
              {t('subtitleStats', {
                total: formatNumber(stats.total),
                overdue: formatNumber(stats.overdue),
              })}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          {t('newLead')}
        </button>
      </div>

      {/* Stat chips */}
      {stats?.byStatus && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(stats.byStatus).map(([status, count]) => {
            const label = KNOWN_STATUSES.has(status)
              ? t(`statuses.${status}`)
              : status.replace(/_/g, ' ')
            return (
              <button
                type="button"
                key={status}
                onClick={() =>
                  setFilter((f) => ({
                    ...f,
                    status: f.status === status ? undefined : status,
                    page: 1,
                  }))
                }
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors tabular-nums ${
                  filter.status === status
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-300'
                    : 'border-border bg-card hover:bg-muted text-muted-foreground'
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
      {isError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {tErrors('loadFailed')}
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-md border border-destructive/30 px-3 py-1 text-xs font-medium hover:bg-destructive/10 transition-colors"
          >
            {tCommon('retry')}
          </button>
        </div>
      )}

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-14 rounded-md bg-muted animate-pulse" />
          ))}
        </div>
      ) : !isError && leads.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('noLeads')}
          description={t('noLeadsDesc')}
          action={
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              {t('newLead')}
            </button>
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
