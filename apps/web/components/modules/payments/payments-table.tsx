'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { CreditCard, ExternalLink } from 'lucide-react'
import { usePayments, type PaymentsFilter } from '@/lib/hooks/use-payments'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
  DataTableSkeleton,
  LoadErrorBanner,
} from '@/components/shared/data-table'
import { Badge } from '@/components/ui/badge'
import { ReversePaymentDialog } from '@/components/modules/payments/reverse-payment-dialog'
import type { Payment } from '@/lib/types-20c'
import { useFormatters } from '@/lib/hooks/use-formatters'

const METHODS = ['CASH', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER'] as const

export function PaymentsTable() {
  const t = useTranslations('payments')
  const { formatAmount, formatDate } = useFormatters()
  const [filter, setFilter] = useState<PaymentsFilter>({ page: 1, limit: 20 })
  const { data, isLoading, isError, refetch } = usePayments(filter)
  const [reversing, setReversing] = useState<Payment | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={t('allMethods')}
          value={filter.method ?? ''}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, method: e.target.value || undefined, page: 1 }))}
        >
          <option value="">{t('allMethods')}</option>
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {t(`methods.${m}`)}
            </option>
          ))}
        </select>
        <input
          type="date"
          dir="ltr"
          aria-label={t('fromDateAria')}
          value={filter.from ?? ''}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, from: e.target.value || undefined, page: 1 }))}
        />
        <input
          type="date"
          dir="ltr"
          aria-label={t('toDateAria')}
          value={filter.to ?? ''}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, to: e.target.value || undefined, page: 1 }))}
        />
      </div>

      {isLoading ? (
        <DataTableSkeleton rows={6} />
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState
          icon={<CreditCard className="h-8 w-8" aria-hidden="true" />}
          title={t('noPayments')}
          description={t('noPaymentsDesc')}
        />
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('deal')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('customer')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('amount')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('method')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('reference')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('date')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('receipt')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {data.data.map((p) => {
              const methodLabel = METHODS.includes(p.method as (typeof METHODS)[number])
                ? t(`methods.${p.method}`)
                : p.method.replace(/_/g, ' ')
              return (
                <tr key={p.id} className="transition-colors hover:bg-muted/40">
                  <td dir="ltr" className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                    <Link
                      href={`/deals/${p.dealId}`}
                      className="underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {p.deal?.dealNumber ?? p.dealId.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                    {p.deal?.customer.fullName ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-end font-semibold text-success tabular-nums whitespace-nowrap">
                    {formatAmount(p.amount)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Badge tone="neutral">{methodLabel}</Badge>
                  </td>
                  <td dir="ltr" className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                    {p.referenceNumber ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground tabular-nums whitespace-nowrap">
                    {formatDate(p.paidAt)}
                  </td>
                  <td className="px-4 py-3 text-end whitespace-nowrap">
                    <span className="inline-flex items-center gap-3">
                      {p.status === 'COMPLETED' ? (
                        <Link href={`/print/receipt/${p.id}`} target="_blank" className="text-xs font-medium text-primary underline-offset-4 hover:underline">
                          {t('printReceipt')}
                        </Link>
                      ) : (
                        <Badge tone="neutral">{t('notCounted')}</Badge>
                      )}
                      {p.status === 'COMPLETED' && (
                        <button type="button" onClick={() => setReversing(p)} className="min-h-8 text-xs font-medium text-destructive underline-offset-4 hover:underline">
                          {t('reverse')}
                        </button>
                      )}
                      {p.receiptUrl && (
                        <a
                          href={p.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          {t('viewReceipt')}
                        </a>
                      )}
                    </span>
                  </td>
                </tr>
              )
            })}
          </DataTableBody>
        </DataTableCard>
      )}

      <ReversePaymentDialog payment={reversing} onClose={() => setReversing(null)} />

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
