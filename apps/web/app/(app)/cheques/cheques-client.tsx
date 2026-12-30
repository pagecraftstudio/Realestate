'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Landmark, Plus } from 'lucide-react'
import { useCheques, type Cheque, type ChequesFilter, type ChequeStatus } from '@/lib/hooks/use-cheques'
import { useAuthStore } from '@/stores/auth.store'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  DataTableCard, DataTableHead, DataTableHeaderCell, DataTableBody, DataTableSkeleton, LoadErrorBanner,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { ChequeFormDialog, ChequeStatusDialog, type ChequeAction } from '@/components/modules/cheques/cheque-dialogs'

const STATUSES: ChequeStatus[] = ['RECEIVED', 'DEPOSITED', 'CLEARED', 'BOUNCED', 'REPLACED', 'CANCELLED']

// What can happen next to a cheque in each state.
const NEXT: Record<ChequeStatus, (ChequeAction | 'REPLACE')[]> = {
  RECEIVED:  ['DEPOSITED', 'REPLACE', 'CANCELLED'],
  DEPOSITED: ['CLEARED', 'BOUNCED'],
  BOUNCED:   ['DEPOSITED', 'REPLACE'],
  CLEARED:   [],
  REPLACED:  [],
  CANCELLED: [],
}

export function ChequesClient() {
  const t = useTranslations('cheques')
  const tCommon = useTranslations('common')
  const { formatAmount, formatDate } = useFormatters()
  const { can } = useCan()
  const canUpdate = can('payments', 'update')
  const noRedeposit = useAuthStore((s) => s.user?.collectionRules?.redepositBounced === false)
  const [filter, setFilter] = useState<ChequesFilter>({ page: 1, limit: 30 })
  const { data, isLoading, isError, refetch } = useCheques(filter)
  const [adding, setAdding] = useState<{ replaces?: Cheque } | null>(null)
  const [acting, setActing] = useState<{ cheque: Cheque; action: ChequeAction } | null>(null)

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={canUpdate && (
          <Button type="button" onClick={() => setAdding({})}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('add')}
          </Button>
        )}
      />

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={t('allStatuses')}
          value={filter.status ?? ''}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter({ page: 1, limit: 30, status: e.target.value || undefined })}
        >
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
        </select>
        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input bg-surface px-3 text-sm text-foreground">
          <input
            type="checkbox"
            checked={!!filter.dueToDeposit}
            className="h-4 w-4 rounded border-input accent-primary"
            onChange={(e) => setFilter({ page: 1, limit: 30, dueToDeposit: e.target.checked ? 'true' : undefined })}
          />
          {t('dueToDeposit')}
        </label>
      </div>

      {isLoading ? (
        <DataTableSkeleton rows={6} />
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState icon={<Landmark className="h-8 w-8" aria-hidden="true" />} title={t('empty')} description={t('emptyDesc')} />
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('number')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('client')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('dueDate')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('amount')}</DataTableHeaderCell>
              <DataTableHeaderCell>{tCommon('status')}</DataTableHeaderCell>
              {canUpdate && (
                <DataTableHeaderCell align="end"><span className="sr-only">{tCommon('actions')}</span></DataTableHeaderCell>
              )}
            </tr>
          </DataTableHead>
          <DataTableBody>
            {data.data.map((c) => (
              <tr key={c.id} className="transition-colors hover:bg-muted/40">
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="font-mono text-sm text-foreground"><bdi>{c.chequeNumber}</bdi></div>
                  <div className="text-xs text-muted-foreground">{c.bankName}</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="text-foreground">{c.deal.customer.fullName}</div>
                  <Link href={`/deals/${c.dealId}`} dir="ltr" className="font-mono text-xs text-muted-foreground underline-offset-4 hover:underline">
                    {c.deal.dealNumber}
                  </Link>
                </td>
                <td className="px-4 py-3 tabular-nums whitespace-nowrap">{formatDate(c.dueDate)}</td>
                <td className="px-4 py-3 text-end font-medium tabular-nums whitespace-nowrap">{formatAmount(c.amount)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge value={c.status} />
                  {c.status === 'BOUNCED' && c.bounceReason && (
                    <div className="mt-1 text-xs text-muted-foreground">{c.bounceReason}</div>
                  )}
                </td>
                {canUpdate && (
                  <td className="px-4 py-3 text-end whitespace-nowrap">
                    <div className="flex justify-end gap-1.5">
                      {NEXT[c.status].filter((a) => !(noRedeposit && c.status === 'BOUNCED' && a === 'DEPOSITED')).map((action) => (
                        <Button
                          key={action}
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => (action === 'REPLACE' ? setAdding({ replaces: c }) : setActing({ cheque: c, action }))}
                        >
                          {t(`actions.${action}`)}
                        </Button>
                      ))}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </DataTableBody>
        </DataTableCard>
      )}

      {data && (
        <Pagination
          page={filter.page ?? 1}
          pages={data.meta.pages}
          total={data.meta.total}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}

      {adding && <ChequeFormDialog replaces={adding.replaces} onClose={() => setAdding(null)} />}
      {acting && <ChequeStatusDialog {...acting} onClose={() => setActing(null)} />}
    </div>
  )
}
