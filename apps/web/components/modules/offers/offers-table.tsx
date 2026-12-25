'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Tag } from 'lucide-react'
import { useOffers, useUpdateOfferStatus, type OffersFilter } from '@/lib/hooks/use-offers'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  DataTableBody,
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableSkeleton,
  LoadErrorBanner,
} from '@/components/shared/data-table'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { OfferStatus } from '@/lib/types-20b'

const STATUSES: OfferStatus[] = ['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'WITHDRAWN']

export function OffersTable() {
  const t = useTranslations('offers')
  const tCommon = useTranslations('common')
  const { formatAmount, formatPercent, formatDate } = useFormatters()
  const [filter, setFilter] = useState<OffersFilter>({ page: 1, limit: 20 })
  const { data, isLoading, isError, refetch } = useOffers(filter)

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
        <DataTableSkeleton rows={6} />
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState
          icon={Tag}
          title={t('noOffers')}
          description={t('noOffersDesc')}
        />
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('client')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('unit')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('originalPrice')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('offeredPrice')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('discount')}</DataTableHeaderCell>
              <DataTableHeaderCell>{tCommon('status')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('expires')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">
                <span className="sr-only">{tCommon('actions')}</span>
              </DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {data.data.map((offer) => {
              const status = offer.status as OfferStatus
              const expired = offer.expiresAt && new Date(offer.expiresAt) < new Date()
              return (
                <tr key={offer.id} className="transition-colors hover:bg-muted/40">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {offer.lead?.fullName ?? offer.customer?.fullName ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {t('unitLine', { unit: offer.unit.unitNumber })}
                    <span className="ms-1 text-xs text-muted-foreground/80">· {offer.unit.project.name}</span>
                  </td>
                  <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">
                    {formatAmount(offer.originalPrice)}
                  </td>
                  <td className="px-4 py-3 text-end font-medium text-foreground tabular-nums">
                    {formatAmount(offer.offeredPrice)}
                  </td>
                  <td className="px-4 py-3 text-end text-success tabular-nums">
                    {Number(offer.discountPct) > 0
                      ? formatPercent(-Number(offer.discountPct), { maximumFractionDigits: 1 })
                      : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={status} />
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums">
                    {offer.expiresAt ? (
                      <span className={expired ? 'font-medium text-destructive' : 'text-muted-foreground'}>
                        {formatDate(offer.expiresAt)}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-end">
                    {status === 'SENT' && (
                      <div className="flex justify-end gap-1.5">
                        <AcceptRejectButtons offerId={offer.id} />
                      </div>
                    )}
                  </td>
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

function AcceptRejectButtons({ offerId }: { offerId: string }) {
  const t = useTranslations('offers')
  const update = useUpdateOfferStatus(offerId)
  return (
    <>
      <button
        type="button"
        onClick={() => update.mutate('ACCEPTED')}
        disabled={update.isPending}
        className="rounded-md border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-medium text-success transition-colors hover:bg-success/20 disabled:opacity-50"
      >
        {t('accept')}
      </button>
      <button
        type="button"
        onClick={() => update.mutate('REJECTED')}
        disabled={update.isPending}
        className="rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20 disabled:opacity-50"
      >
        {t('reject')}
      </button>
    </>
  )
}
