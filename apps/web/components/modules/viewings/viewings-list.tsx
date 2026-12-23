'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle, Calendar, Clock, MapPin, CheckCircle, XCircle } from 'lucide-react'
import { useViewings, useCancelViewing, type ViewingsFilter } from '@/lib/hooks/use-viewings'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { EmptyState } from '@/components/shared/empty-state'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Pagination } from '@/components/shared/pagination'
import type { ViewingStatus } from '@/lib/types-20b'

const STATUS_STYLES: Record<ViewingStatus, string> = {
  SCHEDULED:   'bg-blue-100 text-blue-700',
  CONFIRMED:   'bg-indigo-100 text-indigo-700',
  COMPLETED:   'bg-emerald-100 text-emerald-700',
  CANCELLED:   'bg-zinc-100 text-zinc-500',
  NO_SHOW:     'bg-red-100 text-red-600',
  RESCHEDULED: 'bg-amber-100 text-amber-700',
}

const KNOWN_VIEWING_STATUSES = new Set<string>([
  'SCHEDULED',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
  'RESCHEDULED',
])

function ViewingStatusBadge({ status }: { status: ViewingStatus }) {
  const t = useTranslations('viewings')
  const label = KNOWN_VIEWING_STATUSES.has(status)
    ? t(`statuses.${status}`)
    : String(status).replace(/_/g, ' ')
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status] ?? 'bg-zinc-100 text-zinc-500'}`}>
      {label}
    </span>
  )
}

interface Props { defaultFilter?: ViewingsFilter }

export function ViewingsList({ defaultFilter = {} }: Props) {
  const t = useTranslations('viewings')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { locale, formatNumber, formatTime } = useFormatters()

  const [filter, setFilter] = useState<ViewingsFilter>({ page: 1, limit: 15, ...defaultFilter })
  const [cancelId, setCancelId] = useState<string | null>(null)
  const { data, isLoading, isError, refetch } = useViewings(filter)
  const cancel = useCancelViewing(cancelId ?? '')

  const STATUSES: ViewingStatus[] = ['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'RESCHEDULED']
  const monthFormatter = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', { month: 'short' })

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={t('allStatuses')}
          className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm"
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
          className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm"
          onChange={(e) => setFilter((f) => ({ ...f, from: e.target.value || undefined, page: 1 }))}
        />
        <input
          type="date"
          dir="ltr"
          aria-label={t('toDateAria')}
          className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm"
          onChange={(e) => setFilter((f) => ({ ...f, to: e.target.value || undefined, page: 1 }))}
        />
      </div>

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

      {isLoading ? (
        <div className="h-48 flex items-center justify-center text-zinc-400 text-sm">{tCommon('loading')}</div>
      ) : !isError && !data?.data.length ? (
        <EmptyState
          icon={<Calendar className="h-8 w-8" />}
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
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                {/* Date block */}
                <div className="shrink-0 w-16 text-center">
                  <div className="text-lg font-bold text-zinc-900 dark:text-zinc-100 leading-none tabular-nums">
                    {formatNumber(dt.getDate())}
                  </div>
                  <div className="text-xs text-zinc-400 uppercase mt-0.5">
                    {monthFormatter.format(dt)}
                  </div>
                  <div className="text-xs text-zinc-500 mt-1 flex items-center gap-0.5 justify-center tabular-nums">
                    <Clock className="h-3 w-3" />
                    {formatTime(dt)}
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100 text-sm">
                      {viewing.lead?.fullName ?? viewing.customer?.fullName ?? tCommon('unknown')}
                    </span>
                    <ViewingStatusBadge status={viewing.status} />
                    {isUpcoming && (
                      <span className="text-[10px] bg-amber-50 text-amber-600 border border-amber-200 rounded-full px-1.5 py-0.5">
                        {t('upcoming')}
                      </span>
                    )}
                  </div>
                  {viewing.unit && (
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {t('unitLine', { unit: viewing.unit.unitNumber, project: viewing.unit.project.name })}
                    </p>
                  )}
                  {viewing.location && (
                    <div className="flex items-center gap-1 text-xs text-zinc-400 mt-0.5">
                      <MapPin className="h-3 w-3" />
                      {viewing.location}
                    </div>
                  )}
                  {viewing.outcome && (
                    <p className="text-xs text-zinc-500 mt-1 italic">{`"${viewing.outcome}"`}</p>
                  )}
                </div>

                {/* Agent + actions */}
                <div className="flex items-center gap-3 shrink-0">
                  <AgentAvatar agent={viewing.agent} size="sm" />
                  {viewing.status === 'SCHEDULED' && (
                    <button
                      type="button"
                      onClick={() => setCancelId(viewing.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-400 transition-colors"
                      title={t('cancel')}
                      aria-label={t('cancel')}
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  )}
                  {viewing.status === 'COMPLETED' && (
                    <CheckCircle className="h-4 w-4 text-emerald-500" />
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
