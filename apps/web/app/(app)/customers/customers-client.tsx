'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus, Search, Users } from 'lucide-react'
import { useCustomers, type CustomersFilter } from '@/lib/hooks/use-customers'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { CustomersTable } from '@/components/modules/customers/customers-table'
import { CustomerFormDialog } from '@/components/modules/customers/customer-form-dialog'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { DataTableSkeleton, LoadErrorBanner } from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'

export function CustomersClient() {
  const t = useTranslations('customers')
  const { formatNumber } = useFormatters()

  const [filter, setFilter] = useState<CustomersFilter>({ page: 1, limit: 20 })
  const [showCreate, setShowCreate] = useState(false)

  const { data, isLoading, isError, refetch } = useCustomers(filter)
  const customers = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('title')}
        description={
          meta ? t('totalCount', { total: formatNumber(meta.total) }) : undefined
        }
        actions={
          <Button type="button" onClick={() => setShowCreate(true)} className="whitespace-nowrap shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('newCustomer')}
          </Button>
        }
      />

      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="text"
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
          value={filter.search ?? ''}
          onChange={(e) => setFilter((f) => ({ ...f, search: e.target.value || undefined, page: 1 }))}
          className="h-9 w-full rounded-md border border-input bg-surface ps-8 pe-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {isError && <LoadErrorBanner onRetry={() => void refetch()} />}

      {isLoading ? (
        <DataTableSkeleton rows={6} />
      ) : !isError && customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('noCustomers')}
          description={t('noCustomersDesc')}
          action={
            <Button type="button" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('newCustomer')}
            </Button>
          }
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

      <CustomerFormDialog open={showCreate} onOpenChange={setShowCreate} />
    </div>
  )
}
