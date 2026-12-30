'use client'

import { useState } from 'react'
import { PendingReschedules } from '@/components/modules/installments/reschedules'
import { RecordPaymentDialog } from '@/components/modules/payments/record-payment-dialog'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Filter } from 'lucide-react'
import {
  useInstallments,
  type InstallmentsFilter,
} from '@/lib/hooks/use-installments'
import { useCan } from '@/lib/hooks/use-can'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
  DataTableSkeleton,
  LoadErrorBanner,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { cn } from '@/lib/utils'
import type { InstallmentStatus } from '@/lib/types-20c'

const ROW_BG: Record<InstallmentStatus, string> = {
  UPCOMING: '',
  DUE: 'bg-warning/5',
  PARTIALLY_PAID: '',
  OVERDUE: 'bg-destructive/5',
  PAID: 'opacity-60',
  CANCELLED: 'opacity-50',
}

const STATUSES: InstallmentStatus[] = ['UPCOMING', 'DUE', 'PARTIALLY_PAID', 'OVERDUE', 'PAID', 'CANCELLED']

export function InstallmentsTable() {
  const t = useTranslations('installments')
  const tCommon = useTranslations('common')
  const { formatAmount, formatDate, formatNumber } = useFormatters()
  const { can } = useCan()
  const canUpdate = can('installments', 'update')
  const [filter, setFilter] = useState<InstallmentsFilter>({ page: 1, limit: 30 })
  const { data, isLoading, isError, refetch } = useInstallments(filter)
  const [paying, setPaying] = useState<{ id: string; dealId: string; remaining: number } | null>(null)

  return (
    <div className="space-y-4">
      <PendingReschedules />
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={t('allStatuses')}
          value={filter.status ?? ''}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}
        >
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`statuses.${s}`)}
            </option>
          ))}
        </select>
        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input bg-surface px-3 text-sm text-foreground">
          <input
            type="checkbox"
            checked={!!filter.overdueOnly}
            className="h-4 w-4 rounded border-input accent-primary"
            onChange={(e) =>
              setFilter((f) => ({ ...f, overdueOnly: e.target.checked || undefined, page: 1 }))
            }
          />
          {t('overdueOnly')}
        </label>
      </div>

      {isLoading ? (
        <DataTableSkeleton rows={6} />
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState
          icon={<Filter className="h-8 w-8" aria-hidden="true" />}
          title={t('noInstallments')}
          description={t('noInstallmentsDesc')}
        />
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('number')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('deal')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('dueDate')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('amount')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('paidAmount')}</DataTableHeaderCell>
              <DataTableHeaderCell>{tCommon('status')}</DataTableHeaderCell>
              {canUpdate && (
                <DataTableHeaderCell align="end">
                  <span className="sr-only">{tCommon('actions')}</span>
                </DataTableHeaderCell>
              )}
            </tr>
          </DataTableHead>
          <DataTableBody>
            {data.data.map((inst) => {
              const status = inst.status as InstallmentStatus
              const isOverdue = status === 'OVERDUE'
              const daysOverdue = isOverdue
                ? Math.floor((Date.now() - new Date(inst.dueDate).getTime()) / 86400000)
                : 0

              return (
                <tr key={inst.id} className={cn('transition-colors hover:bg-muted/40', ROW_BG[status])}>
                  <td className="px-4 py-3 text-muted-foreground tabular-nums whitespace-nowrap">
                    {formatNumber(inst.installmentNumber)}
                  </td>
                  <td dir="ltr" className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                    <Link
                      href={`/deals/${inst.dealId}`}
                      className="underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {inst.dealNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                    <span className={cn(isOverdue ? 'font-medium text-destructive' : 'text-foreground')}>
                      {formatDate(inst.dueDate)}
                    </span>
                    {isOverdue && daysOverdue > 0 && (
                      <span className="ms-1.5 text-xs text-destructive">
                        {t('daysOverdue', { days: formatNumber(daysOverdue) })}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end font-medium text-foreground tabular-nums whitespace-nowrap">
                    {formatAmount(inst.amount)}
                    {!!inst.lateFee && (
                      <span className="block text-xs font-normal text-destructive">{t('lateFee', { amount: formatAmount(inst.lateFee) })}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end text-muted-foreground tabular-nums whitespace-nowrap">
                    {inst.paidAmount ? formatAmount(inst.paidAmount) : '—'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge value={status} />
                  </td>
                  {canUpdate && (
                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      {status !== 'PAID' && status !== 'CANCELLED' && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setPaying({ id: inst.id, dealId: inst.dealId, remaining: Number(inst.remainingAmount) })}
                          className="border-success/30 text-success hover:bg-success/10 hover:text-success"
                        >
                          {t('markPaid')}
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              )
            })}
          </DataTableBody>
        </DataTableCard>
      )}

      {paying && (
        <RecordPaymentDialog
          dealId={paying.dealId}
          installmentId={paying.id}
          defaultAmount={paying.remaining}
          onClose={() => setPaying(null)}
        />
      )}

      {data && (
        <Pagination
          page={filter.page ?? 1}
          pages={data.meta.pages}
          total={data.meta.total}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}
    </div>
  )
}
