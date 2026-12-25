'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Calendar, Clock, MapPin, CheckCircle, XCircle } from 'lucide-react'
import { useViewings, useCancelViewing, type ViewingsFilter } from '@/lib/hooks/use-viewings'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { EmptyState } from '@/components/shared/empty-state'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Pagination } from '@/components/shared/pagination'
import { StatusBadge } from '@/components/shared/status-badge'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { badgeStyles } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { ViewingStatus } from '@/lib/types-20b'

interface Props { defaultFilter?: ViewingsFilter }

const STATUSES: ViewingStatus[] = ['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'RESCHEDULED']
const controlCls =
  'h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function ViewingsList({ defaultFilter = {} }: Props) {
  const t = useTranslations('viewings')
  const tCommon = useTranslations('common')
  const { locale, formatNumber, formatTime } = useFormatters()

  const [filter, setFilter] = useState<ViewingsFilter>({ page: 1, limit: 15, ...defaultFilter })
  const [cancelId, setCancelId] = useState<string | null>(null)
  const { data, isLoading, isError, refetch } = useViewings(filter)
  const cancel = useCancelViewing(cancelId ?? '')

  const monthFormatter = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', { month: 'short' })

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={t('allStatuses')}
          className={controlCls}
          onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}
        >
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{t(`statuses.${s}`)}</option>
          ))}
        </select>
        <input
          type="date"
          dir="ltr"
          aria-label={t('fromDateAria')}
          className={`${controlCls} tabular-nums`}
          onChange={(e) => setFilter((f) => ({ ...f, from: e.target.value || undefined, page: 1 }))}
        />
        <input
          type="date"
          dir="ltr"
          aria-label={t('toDateAria')}
          className={`${controlCls} tabular-nums`}
          onChange={(e) => setFilter((f) => ({ ...f, to: e.target.value || undefined, page: 1 }))}
        />
      </div>

      {isError && <LoadErrorBanner onRetry={() => void refetch()} />}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg border border-border bg-muted animate-pulse" />
          ))}
        </div>
      ) : !isError && !data?.data.length ? (
        <EmptyState
          icon={Calendar}
          title={t('noViewings')}
          description={t('noViewingsDesc')}
        />
      ) : (
        <div className="space-y-3">
          {(data?.data ?? []).map((viewing) => {
            const dt = new Date(viewing.scheduledAt)
            const isUpcoming = dt > new Date() && viewing.status === 'SCHEDULED'
            return (
              <div
                key={viewing.id}
                className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center"
              >
                {/* Date block */}
                <div className="w-16 shrink-0 rounded-md bg-muted/60 py-2 text-center">
                  <div className="text-lg font-semibold leading-none text-foreground tabular-nums">
                    {formatNumber(dt.getDate())}
                  </div>
                  <div className="mt-0.5 text-[11px] uppercase text-muted-foreground">
                    {monthFormatter.format(dt)}
                  </div>
                  <div className="mt-1 flex items-center justify-center gap-0.5 text-[11px] text-muted-foreground tabular-nums">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {formatTime(dt)}
                  </div>
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {viewing.lead?.fullName ?? viewing.customer?.fullName ?? tCommon('unknown')}
                    </span>
                    <StatusBadge value={viewing.status} />
                    {isUpcoming && (
                      <span className={cn(badgeStyles({ tone: 'neutral' }), 'border-warning/30 bg-warning/10 text-warning')}>
                        {t('upcoming')}
                      </span>
                    )}
                  </div>
                  {viewing.unit && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t('unitLine', { unit: viewing.unit.unitNumber, project: viewing.unit.project.name })}
                    </p>
                  )}
                  {viewing.location && (
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {viewing.location}
                    </div>
                  )}
                  {viewing.outcome && (
                    <p className="mt-1 text-xs italic text-muted-foreground">{`"${viewing.outcome}"`}</p>
                  )}
                </div>

                {/* Agent + actions */}
                <div className="flex shrink-0 items-center gap-3">
                  <AgentAvatar agent={viewing.agent} size="sm" />
                  {viewing.status === 'SCHEDULED' && (
                    <button
                      type="button"
                      onClick={() => setCancelId(viewing.id)}
                      className="rounded-md p-1.5 text-destructive transition-colors hover:bg-destructive/10"
                      title={t('cancel')}
                      aria-label={t('cancel')}
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  {viewing.status === 'COMPLETED' && (
                    <CheckCircle className="h-4 w-4 text-success" aria-hidden="true" />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {data && (
        <Pagination
          page={filter.page ?? 1}
          pages={data.meta.pages}
          total={data.meta.total}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}

      <ConfirmDialog
        open={!!cancelId}
        title={t('cancelConfirm')}
        description={t('cancelFullDesc')}
        confirmLabel={t('cancel')}
        variant="destructive"
        loading={cancel.isPending}
        onConfirm={async () => {
          if (cancelId) {
            await cancel.mutateAsync()
            setCancelId(null)
          }
        }}
        onCancel={() => setCancelId(null)}
        onOpenChange={(v) => {
          if (!v) setCancelId(null)
        }}
      />
    </div>
  )
}
