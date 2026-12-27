'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  FileSignature, Plus, XCircle, Building2, User, DollarSign, Calendar,
} from 'lucide-react'
import {
  useContracts, useCreateContract, useUpdateContractStatus,
  useDeleteContract, type ContractsFilter,
} from '@/lib/hooks/use-contracts'
import { useDeals } from '@/lib/hooks/use-deals'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { StatusBadge } from '@/components/shared/status-badge'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { SearchableSelect } from '@/components/shared/searchable-select'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { useForm } from 'react-hook-form'
import type { Contract, ContractStatus } from '@/lib/types'

const CONTRACT_STATUSES: ContractStatus[] = [
  'DRAFT', 'SENT', 'SIGNED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED',
]

const TRANSITIONS: Record<ContractStatus, ContractStatus[]> = {
  DRAFT:     ['SENT', 'CANCELLED'],
  SENT:      ['SIGNED', 'CANCELLED', 'EXPIRED'],
  SIGNED:    ['ACTIVE', 'CANCELLED'],
  ACTIVE:    ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  EXPIRED:   ['DRAFT'],
}

const CONTRACT_TYPES = ['SALE', 'RENTAL', 'RESERVATION', 'OTHER'] as const
const CONTRACT_CURRENCIES = ['AED', 'EGP', 'SAR', 'USD', 'EUR'] as const

const inputCls =
  'mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

// ─── Create dialog ────────────────────────────────────────────────────────────

type CreateFormValues = {
  contractType: string
  contractDate: string
  handoverDate: string
  totalValue: string
  currency: string
  terms: string
  notes: string
}

function CreateContractDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const t = useTranslations('contracts')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const tSettings = useTranslations('settings')
  const { formatAmount } = useFormatters()
  const create = useCreateContract()
  const { data: dealsData, isLoading: dealsLoading } = useDeals({ limit: 100 })
  const [dealId, setDealId] = useState('')
  const [submitError, setSubmitError] = useState('')

  const { register, handleSubmit, reset, setValue, formState: { isSubmitting } } =
    useForm<CreateFormValues>({
      defaultValues: { contractType: 'SALE', currency: 'AED' },
    })

  const dealOptions = useMemo(
    () =>
      (dealsData?.data ?? []).map((d) => ({
        value: d.id,
        label: d.customer.fullName,
        subtitle: `${d.unit.project.name} · ${d.unit.unitNumber}`,
        meta: formatAmount(d.netSaleValue),
      })),
    [dealsData, formatAmount],
  )

  function handleDealSelect(nextId: string) {
    setDealId(nextId)
    const found = dealsData?.data?.find((d) => d.id === nextId)
    if (found?.netSaleValue != null) {
      setValue('totalValue', String(found.netSaleValue))
    }
  }

  const onSubmit = async (v: CreateFormValues) => {
    setSubmitError('')
    if (!dealId) {
      setSubmitError(t('fields.selectDeal'))
      return
    }
    try {
      await create.mutateAsync({
        dealId,
        contractType: v.contractType,
        contractDate: v.contractDate ? new Date(v.contractDate).toISOString() : undefined,
        handoverDate: v.handoverDate ? new Date(v.handoverDate).toISOString() : undefined,
        totalValue: Number(v.totalValue),
        currency: v.currency,
        terms: v.terms || undefined,
        notes: v.notes || undefined,
      })
      setDealId('')
      reset()
      onOpenChange(false)
    } catch {
      setSubmitError(tErrors('saveFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('newContract')}</DialogTitle>
        </DialogHeader>

        {submitError && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-muted-foreground">
                {t('fields.deal')} *
              </label>
              <div className="mt-1">
                <SearchableSelect
                  options={dealOptions}
                  value={dealId}
                  onChange={handleDealSelect}
                  placeholder={t('fields.selectDeal')}
                  searchPlaceholder={t('fields.searchDeals')}
                  emptyLabel={t('fields.noDealsFound')}
                  loading={dealsLoading}
                  loadingLabel={tCommon('loading')}
                />
              </div>
            </div>
            <div>
              <label htmlFor="contract-type" className="text-xs font-medium text-muted-foreground">
                {t('fields.contractType')}
              </label>
              <select id="contract-type" {...register('contractType')} className={inputCls}>
                {CONTRACT_TYPES.map((ct) => (
                  <option key={ct} value={ct}>{t(`types.${ct}`)}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="contract-currency" className="text-xs font-medium text-muted-foreground">
                {t('fields.currency')}
              </label>
              <select id="contract-currency" {...register('currency')} className={inputCls}>
                {CONTRACT_CURRENCIES.map((c) => (
                  <option key={c} value={c}>{tSettings(`currencies.${c}`)}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="contract-value" className="text-xs font-medium text-muted-foreground">
                {t('fields.totalValue')} *
              </label>
              <input
                id="contract-value"
                {...register('totalValue', { required: true })}
                dir="ltr"
                type="number"
                step="any"
                className={`${inputCls} tabular-nums`}
                placeholder={t('fields.totalValuePlaceholder')}
              />
            </div>
            <div>
              <label htmlFor="contract-date" className="text-xs font-medium text-muted-foreground">
                {t('fields.contractDate')}
              </label>
              <input
                id="contract-date"
                {...register('contractDate')}
                dir="ltr"
                type="date"
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="contract-handover" className="text-xs font-medium text-muted-foreground">
                {t('fields.handoverDate')}
              </label>
              <input
                id="contract-handover"
                {...register('handoverDate')}
                dir="ltr"
                type="date"
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="contract-terms" className="text-xs font-medium text-muted-foreground">
                {t('fields.terms')}
              </label>
              <textarea
                id="contract-terms"
                {...register('terms')}
                rows={3}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder={t('fields.termsPlaceholder')}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="contract-notes" className="text-xs font-medium text-muted-foreground">
                {t('fields.notes')}
              </label>
              <textarea
                id="contract-notes"
                {...register('notes')}
                rows={2}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('creating') : t('createSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Status transition menu ───────────────────────────────────────────────────

function StatusTransitionMenu({ contract }: { contract: Contract }) {
  const t = useTranslations('contracts')
  const update = useUpdateContractStatus(contract.id)
  const next = TRANSITIONS[contract.status]
  if (next.length === 0) return null

  return (
    <div className="flex flex-wrap gap-1.5 pt-1">
      {next.map((s) => (
        <button
          type="button"
          key={s}
          disabled={update.isPending}
          onClick={() => update.mutate({ status: s })}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          <span className="inline-block rtl:rotate-180" aria-hidden="true">→</span>
          {t(`statuses.${s}`)}
        </button>
      ))}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function ContractsClient() {
  const t = useTranslations('contracts')
  const tCommon = useTranslations('common')
  const { formatAmount, formatMoney, formatDate, formatNumber } = useFormatters()
  const [filter, setFilter] = useState<ContractsFilter>({ page: 1, limit: 20 })
  const [showCreate, setShowCreate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Contract | null>(null)

  const { data, isLoading, isError, refetch } = useContracts(filter)
  const deleteContract = useDeleteContract()

  const contracts = data?.data ?? []
  const meta = data?.meta

  const byStatus = contracts.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] ?? 0) + 1
    return acc
  }, {})

  const totalValue = contracts.reduce((s, c) => s + Number(c.totalValue), 0)
  const uniqueCurrencies = Array.from(new Set(contracts.map((c) => c.currency).filter(Boolean)))
  const summaryCurrency = uniqueCurrencies.length === 1 ? uniqueCurrencies[0] : null

  function fmt(n: number) {
    return summaryCurrency ? formatMoney(n, summaryCurrency) : formatAmount(n)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button type="button" onClick={() => setShowCreate(true)} className="whitespace-nowrap shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('newContract')}
          </Button>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="mb-1 text-xs text-muted-foreground">{t('kpis.total')}</p>
          <p className="text-2xl font-semibold text-foreground tabular-nums">{formatNumber(meta?.total ?? 0)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="mb-1 text-xs text-muted-foreground">{t('kpis.active')}</p>
          <p className="text-2xl font-semibold text-success tabular-nums">{formatNumber(byStatus['ACTIVE'] ?? 0)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="mb-1 text-xs text-muted-foreground">{t('kpis.signed')}</p>
          <p className="text-2xl font-semibold text-primary tabular-nums">{formatNumber(byStatus['SIGNED'] ?? 0)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="mb-1 text-xs text-muted-foreground">{t('kpis.pageValue')}</p>
          <p className="text-xl font-semibold text-foreground tabular-nums">{fmt(totalValue)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={t('allStatuses')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}
        >
          <option value="">{t('allStatuses')}</option>
          {CONTRACT_STATUSES.map((s) => (
            <option key={s} value={s}>{t(`statuses.${s}`)}</option>
          ))}
        </select>
        <select
          aria-label={t('allTypes')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, contractType: e.target.value || undefined, page: 1 }))}
        >
          <option value="">{t('allTypes')}</option>
          {CONTRACT_TYPES.map((ct) => (
            <option key={ct} value={ct}>{t(`types.${ct}`)}</option>
          ))}
        </select>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg border border-border bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : contracts.length === 0 ? (
        <EmptyState
          icon={FileSignature}
          title={t('noContracts')}
          description={t('noContractsDesc')}
        />
      ) : (
        <div className="space-y-3">
          {contracts.map((c) => (
            <div
              key={c.id}
              className="rounded-lg border border-border bg-card p-4 transition-colors hover:border-accent/60"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span dir="ltr" className="font-mono text-sm font-semibold text-foreground tabular-nums">
                      {c.contractNumber}
                    </span>
                    <StatusBadge value={c.status} />
                    <span className="rounded-sm border border-border bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {CONTRACT_TYPES.includes(c.contractType as (typeof CONTRACT_TYPES)[number])
                        ? t(`types.${c.contractType}`)
                        : c.contractType}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{c.customer.fullName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {c.unit.project.name} · {c.unit.unitNumber}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
                      <DollarSign className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="font-medium text-foreground">
                        {formatMoney(c.totalValue, c.currency)}
                      </span>
                    </div>
                    {c.contractDate && (
                      <div className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{formatDate(c.contractDate)}</span>
                      </div>
                    )}
                  </div>

                  {c.signedAt && (
                    <p className="text-xs text-success tabular-nums">
                      ✓ {t('signedAt', { date: formatDate(c.signedAt) })}
                    </p>
                  )}

                  <StatusTransitionMenu contract={c} />
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {!['SIGNED', 'ACTIVE', 'COMPLETED'].includes(c.status) && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={tCommon('delete')}
                      className="rounded-md p-1.5 text-destructive transition-colors hover:bg-destructive/10"
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {meta && meta.pages > 1 && (
        <Pagination
          page={meta.page}
          pages={meta.pages}
          total={meta.total}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}

      <CreateContractDialog open={showCreate} onOpenChange={setShowCreate} />

      <ConfirmDialog
        open={!!deleteTarget}
        title={deleteTarget ? t('deleteConfirm', { number: deleteTarget.contractNumber }) : ''}
        description={t('deleteDesc')}
        confirmLabel={tCommon('delete')}
        variant="destructive"
        loading={deleteContract.isPending}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteContract.mutateAsync(deleteTarget.id)
            setDeleteTarget(null)
          }
        }}
        onCancel={() => setDeleteTarget(null)}
        onOpenChange={(v) => {
          if (!v) setDeleteTarget(null)
        }}
      />
    </div>
  )
}
