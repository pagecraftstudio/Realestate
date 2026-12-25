'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { BedDouble, Bath, Maximize2, Eye, Search } from 'lucide-react'
import { useUnits, type UnitsFilter } from '@/lib/hooks/use-units'
import { UnitStatusBadge } from './unit-status-badge'
import { Pagination } from '@/components/shared/pagination'
import { EmptyState } from '@/components/shared/empty-state'
import {
  DataTableBody,
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableSkeleton,
  LoadErrorBanner,
} from '@/components/shared/data-table'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { UnitStatus, UnitType } from '@/lib/types-20b'

const UNIT_TYPES: UnitType[] = [
  'APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE',
  'STUDIO', 'OFFICE', 'SHOP', 'WAREHOUSE', 'LAND_PLOT', 'OTHER',
]
const STATUSES: UnitStatus[] = [
  'AVAILABLE', 'ON_HOLD', 'RESERVED', 'CONTRACTED', 'SOLD', 'RENTED', 'UNAVAILABLE',
]

interface Props {
  projectId?: string
}

const selectCls =
  'h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function UnitsTable({ projectId }: Props) {
  const router = useRouter()
  const t = useTranslations('units')
  const tCommon = useTranslations('common')
  const { formatAmount, formatNumber } = useFormatters()
  const [filter, setFilter] = useState<UnitsFilter>({ page: 1, limit: 20, projectId })
  const { data, isLoading, isError, refetch } = useUnits(filter)

  function set(patch: Partial<UnitsFilter>) {
    setFilter((f) => ({ ...f, ...patch, page: 1 }))
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="text"
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchPlaceholder')}
            className="h-9 w-52 rounded-md border border-input bg-surface ps-8 pe-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onChange={(e) => set({ search: e.target.value || undefined })}
          />
        </div>
        <select
          aria-label={t('allStatuses')}
          className={selectCls}
          onChange={(e) => set({ status: e.target.value || undefined })}
        >
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{t(`statuses.${s}`)}</option>
          ))}
        </select>
        <select
          aria-label={t('allTypes')}
          className={selectCls}
          onChange={(e) => set({ unitType: e.target.value || undefined })}
        >
          <option value="">{t('allTypes')}</option>
          {UNIT_TYPES.map((ut) => (
            <option key={ut} value={ut}>{t(`types.${ut}`)}</option>
          ))}
        </select>
        <select
          aria-label={t('anyBeds')}
          className={selectCls}
          onChange={(e) => set({ bedrooms: e.target.value ? Number(e.target.value) : undefined })}
        >
          <option value="">{t('anyBeds')}</option>
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n === 0 ? t('studio') : t('bedroomsCount', { count: formatNumber(n) })}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {isLoading ? (
        <DataTableSkeleton rows={6} />
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState
          icon={Maximize2}
          title={t('noUnits')}
          description={t('noUnitsDesc')}
        />
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('unitNumber')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('type')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('floor')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('bedrooms')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('bathrooms')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('area')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('price')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('status')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">
                <span className="sr-only">{tCommon('actions')}</span>
              </DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {data.data.map((unit) => (
              <tr
                key={unit.id}
                className="cursor-pointer transition-colors hover:bg-muted/40"
                onClick={() => router.push(`/units/${unit.id}`)}
              >
                <td className="px-4 py-3 font-medium text-foreground tabular-nums">
                  {unit.unitNumber}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {UNIT_TYPES.includes(unit.unitType)
                    ? t(`types.${unit.unitType}`)
                    : unit.unitType.replace(/_/g, ' ')}
                </td>
                <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">
                  {unit.floor?.floorNumber != null ? formatNumber(unit.floor.floorNumber) : '—'}
                </td>
                <td className="px-4 py-3 text-end tabular-nums">
                  {unit.bedrooms != null ? (
                    <span className="inline-flex items-center justify-end gap-1 text-muted-foreground">
                      <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatNumber(unit.bedrooms)}
                    </span>
                  ) : '—'}
                </td>
                <td className="px-4 py-3 text-end tabular-nums">
                  {unit.bathrooms != null ? (
                    <span className="inline-flex items-center justify-end gap-1 text-muted-foreground">
                      <Bath className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatNumber(unit.bathrooms)}
                    </span>
                  ) : '—'}
                </td>
                <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">
                  {unit.area ? formatNumber(unit.area) : '—'}
                </td>
                <td className="px-4 py-3 text-end font-medium text-foreground tabular-nums">
                  {formatAmount(unit.price)}
                </td>
                <td className="px-4 py-3">
                  <UnitStatusBadge status={unit.status} />
                </td>
                <td className="px-4 py-3 text-end">
                  <Eye className="inline-block h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </td>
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
    </div>
  )
}
