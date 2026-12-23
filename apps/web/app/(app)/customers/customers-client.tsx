'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle, Search, Users } from 'lucide-react'
import { useCustomers, type CustomersFilter } from '@/lib/hooks/use-customers'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { CustomersTable } from '@/components/modules/customers/customers-table'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'

export function CustomersClient() {
  const t = useTranslations('customers')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { formatNumber } = useFormatters()

  const [filter, setFilter] = useState<CustomersFilter>({ page: 1, limit: 20 })

  const { data, isLoading, isError, refetch } = useCustomers(filter)
  const customers = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">{t('title')}</h1>
          {meta && (
            <p className="text-sm text-muted-foreground mt-0.5 tabular-nums">
              {t('totalCount', { total: formatNumber(meta.total) })}
            </p>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
          value={filter.search ?? ''}
          onChange={(e) => setFilter((f) => ({ ...f, search: e.target.value || undefined, page: 1 }))}
          className="w-full rounded-md border border-border bg-background ps-8 pe-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 rounded-md bg-muted animate-pulse" />
          ))}
        </div>
      ) : !isError && customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('noCustomers')}
          description={t('noCustomersDesc')}
        />
      ) : (
        <CustomersTable customers={customers} />
      )}

      {meta && meta.pages > 1 && (
        <Pagination
          page={meta.page}
          pages={meta.pages}
          total={meta.total}
          limit={meta.limit}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}
    </div>
  )
}
