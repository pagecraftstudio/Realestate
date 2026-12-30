'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { BadgeDollarSign, CheckCircle } from 'lucide-react'
import {
  useCommissions,
  useApproveCommission,
  useBulkApproveCommissions,
  useMarkCommissionPaid,
  type CommissionsFilter,
} from '@/lib/hooks/use-commissions'
import { useCan } from '@/lib/hooks/use-can'
import { useAuthStore } from '@/stores/auth.store'
import { EmptyState } from '@/components/shared/empty-state'
import { AgentAvatar } from '@/components/shared/agent-avatar'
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
import type { CommissionStatus } from '@/lib/types-20c'

/** Mirrors the server's mayMoveCommission: the company picks which roles approve and pay. */
function useCommissionSteps() {
  const user = useAuthStore((s) => s.user)
  const owner = user?.role === 'COMPANY_ADMIN' || user?.role === 'SUPER_ADMIN'
  const may = (roles?: string[]) => owner || !roles?.length || roles.includes(user?.role ?? '')
  return { approve: may(user?.commissionRules?.approverRoles), pay: may(user?.commissionRules?.payerRoles) }
}

const STATUSES: CommissionStatus[] = ['PENDING', 'APPROVED', 'PAYABLE', 'PAID', 'CANCELLED']

function ActionCell({
  id,
  status,
  canUpdate,
}: {
  id: string
  status: CommissionStatus
  canUpdate: boolean
}) {
  const t = useTranslations('commissions')
  const approve = useApproveCommission(id)
  const markPaid = useMarkCommissionPaid(id)

  const may = useCommissionSteps()

  if (!canUpdate) return null

  if (status === 'PENDING' && may.approve) {
    return (
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => approve.mutate()}
        loading={approve.isPending}
        className="border-info/30 text-info hover:bg-info/10 hover:text-info"
      >
        {t('approve')}
      </Button>
    )
  }
  if ((status === 'APPROVED' || status === 'PAYABLE') && may.pay) {
    return (
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => markPaid.mutate(status)}
        loading={markPaid.isPending}
        className="border-success/30 text-success hover:bg-success/10 hover:text-success"
      >
        {t('markPaid')}
      </Button>
    )
  }
  return null
}

export function CommissionsTable() {
  const t = useTranslations('commissions')
  const tCommon = useTranslations('common')
  const { formatAmount, formatDate, formatNumber } = useFormatters()
  const { can } = useCan()
  const canUpdate = can('commissions', 'update')
  const steps = useCommissionSteps()
  const canApprove = canUpdate && steps.approve
  const [filter, setFilter] = useState<CommissionsFilter>({ page: 1, limit: 20 })
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const { data, isLoading, isError, refetch } = useCommissions(filter)
  const bulkApprove = useBulkApproveCommissions()

  const pendingIds = (data?.data ?? []).filter((c) => c.status === 'PENDING').map((c) => c.id)
  const allSelected = pendingIds.length > 0 && pendingIds.every((id) => selected.has(id))

  function toggleAll() {
    setSelected((s) => {
      const next = new Set(s)
      if (allSelected) pendingIds.forEach((id) => next.delete(id))
      else pendingIds.forEach((id) => next.add(id))
      return next
    })
  }

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function doBulkApprove() {
    await bulkApprove.mutateAsync(Array.from(selected))
    setSelected(new Set())
  }

  return (
    <div className="space-y-4">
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

        {canApprove && selected.size > 0 && (
          <Button
            type="button"
            onClick={doBulkApprove}
            loading={bulkApprove.isPending}
          >
            <CheckCircle className="h-4 w-4" aria-hidden="true" />
            {t('bulkApproveCount', { count: formatNumber(selected.size) })}
          </Button>
        )}
      </div>

      {isLoading ? (
        <DataTableSkeleton rows={6} />
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState
          icon={<BadgeDollarSign className="h-8 w-8" aria-hidden="true" />}
          title={t('noCommissions')}
          description={t('noCommissionsDesc')}
        />
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              {canApprove && (
                <DataTableHeaderCell className="w-8">
                  <input
                    type="checkbox"
                    aria-label={t('selectAllAria')}
                    className="h-4 w-4 rounded border-input accent-primary"
                    checked={allSelected}
                    onChange={toggleAll}
                  />
                </DataTableHeaderCell>
              )}
              <DataTableHeaderCell>{t('deal')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('customer')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('agent')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('agentAmount')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('managerAmount')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('total')}</DataTableHeaderCell>
              <DataTableHeaderCell>{tCommon('status')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('date')}</DataTableHeaderCell>
              {canUpdate && (
                <DataTableHeaderCell align="end">
                  <span className="sr-only">{tCommon('actions')}</span>
                </DataTableHeaderCell>
              )}
            </tr>
          </DataTableHead>
          <DataTableBody>
            {data.data.map((c) => {
              const status = c.status as CommissionStatus
              const isPending = status === 'PENDING'
              return (
                <tr key={c.id} className="transition-colors hover:bg-muted/40">
                  {canApprove && (
                    <td className="px-4 py-3">
                      {isPending && (
                        <input
                          type="checkbox"
                          aria-label={t('selectRowAria', { name: c.deal.customer.fullName })}
                          className="h-4 w-4 rounded border-input accent-primary"
                          checked={selected.has(c.id)}
                          onChange={() => toggle(c.id)}
                        />
                      )}
                    </td>
                  )}
                  <td dir="ltr" className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                    <Link
                      href={`/deals/${c.dealId}`}
                      className="underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {c.deal.dealNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                    {c.deal.customer.fullName}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <AgentAvatar agent={c.agent} size="sm" />
                  </td>
                  <td className="px-4 py-3 text-end font-medium text-foreground tabular-nums whitespace-nowrap">
                    {formatAmount(c.agentAmount)}
                  </td>
                  <td className="px-4 py-3 text-end text-muted-foreground tabular-nums whitespace-nowrap">
                    {c.managerAmount ? formatAmount(c.managerAmount) : '—'}
                  </td>
                  <td className="px-4 py-3 text-end font-semibold text-foreground tabular-nums whitespace-nowrap">
                    {formatAmount(c.totalAmount)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge value={status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                    {c.paidAt
                      ? formatDate(c.paidAt)
                      : c.approvedAt
                        ? formatDate(c.approvedAt)
                        : formatDate(c.createdAt)}
                  </td>
                  {canUpdate && (
                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      <ActionCell id={c.id} status={status} canUpdate={canUpdate} />
                    </td>
                  )}
                </tr>
              )
            })}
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
    </div>
  )
}
