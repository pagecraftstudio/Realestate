'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Shield, Clock, AlertTriangle } from 'lucide-react'
import { useReservations, useCancelReservation, useApproveReservation, type ReservationsFilter } from '@/lib/hooks/use-reservations'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { EmptyState } from '@/components/shared/empty-state'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Pagination } from '@/components/shared/pagination'
import { StatusBadge } from '@/components/shared/status-badge'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { Badge } from '@/components/ui/badge'
import { downloadDocx, useTemplates } from '@/lib/hooks/use-templates'
import { CreateDealDialog } from '@/components/modules/reservations/create-deal-dialog'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { Reservation, ReservationStatus } from '@/lib/types-20b'

const STATUSES: ReservationStatus[] = ['ACTIVE', 'EXPIRED', 'CANCELLED', 'CONVERTED']

function ExpiryCountdown({ expiresAt }: { expiresAt: string | null }) {
  const t = useTranslations('reservations')
  const { formatNumber } = useFormatters()
  if (!expiresAt) return <span className="text-xs text-muted-foreground">{t('noExpiry')}</span>
  const diff = new Date(expiresAt).getTime() - Date.now()
  const days = Math.floor(diff / 86400000)
  if (diff < 0) {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-destructive">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        {t('expired')}
      </span>
    )
  }
  if (days <= 3) {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-warning tabular-nums">
        <Clock className="h-3 w-3" aria-hidden="true" />
        {t('daysLeftShort', { days: formatNumber(days) })}
      </span>
    )
  }
  return <span className="text-xs text-muted-foreground tabular-nums">{t('daysLeft', { days })}</span>
}

export function ReservationsList() {
  const t = useTranslations('reservations')
  const { formatAmount, formatDate } = useFormatters()
  const [filter, setFilter] = useState<ReservationsFilter>({ page: 1, limit: 20 })
  const [cancelId, setCancelId] = useState<string | null>(null)
  const { data, isLoading, isError, refetch } = useReservations(filter)
  const cancel = useCancelReservation(cancelId ?? '')
  const approve = useApproveReservation()
  const templates = useTemplates()
  const [dealFor, setDealFor] = useState<Reservation | null>(null)
  const { can, role } = useCan()
  const canApprove = can('reservations', 'update') && role !== 'SALES_AGENT'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={t('allStatuses')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}
        >
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{t(`statuses.${s}`)}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg border border-border bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState
          icon={Shield}
          title={t('noReservations')}
          description={t('noReservationsDesc')}
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((res) => {
            const status = res.status as ReservationStatus
            return (
              <div
                key={res.id}
                className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {res.customer.fullName}
                    </span>
                    <StatusBadge value={status} />
                    {status === 'ACTIVE' && res.awaitingApproval && <Badge>{t('awaitingApproval')}</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t('unitLine', { unit: res.unit.unitNumber, project: res.unit.project.name })}
                    {res.unit.project.city ? ` · ${res.unit.project.city}` : ''}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-4">
                    <ExpiryCountdown expiresAt={res.expiresAt} />
                    {res.reservationAmount && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {t('depositLabel', { amount: formatAmount(res.reservationAmount) })}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-end tabular-nums">
                    <p className="text-xs font-semibold text-foreground">
                      {formatAmount(res.unit.price)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(res.reservationDate)}
                    </p>
                  </div>
                  <AgentAvatar agent={res.agent} size="sm" />
                  <Link href={`/print/reservation/${res.id}`} target="_blank" className="rounded-md px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-muted">
                    {t('form')}
                  </Link>
                  {status === 'ACTIVE' && templates.data?.reservation && (
                    <button
                      type="button"
                      onClick={async () => { const problem = await downloadDocx(`/api/v1/templates/reservation/fill/${res.id}`, `reservation-${res.unit.unitNumber}.docx`); if (problem) alert(problem) }}
                      className="rounded-md px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-muted"
                    >
                      {t('formWord')}
                    </button>
                  )}
                  {status === 'ACTIVE' && res.awaitingApproval && canApprove && (
                    <button
                      type="button"
                      disabled={approve.isPending}
                      onClick={() => approve.mutate(res.id)}
                      className="rounded-md px-2.5 py-1.5 text-xs font-medium text-success transition-colors hover:bg-success/10 disabled:opacity-50"
                    >
                      {t('approve')}
                    </button>
                  )}
                  {status === 'ACTIVE' && !res.awaitingApproval && can('deals', 'create') && (
                    <button
                      type="button"
                      onClick={() => setDealFor(res)}
                      className="rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      {t('createDeal')}
                    </button>
                  )}
                  {status === 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() => setCancelId(res.id)}
                      className="rounded-md px-2.5 py-1.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
                    >
                      {t('cancelAction')}
                    </button>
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

      <CreateDealDialog reservation={dealFor} onClose={() => setDealFor(null)} />

      <ConfirmDialog
        open={!!cancelId}
        title={t('cancelConfirm')}
        description={t('cancelDesc')}
        confirmLabel={t('cancel')}
        variant="destructive"
        loading={cancel.isPending}
        onConfirm={async () => {
          if (cancelId) {
            await cancel.mutateAsync(undefined)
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
