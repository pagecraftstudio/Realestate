'use client'

import { useState, useMemo, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SearchableSelect, type SearchableOption } from '@/components/shared/searchable-select'
import { useRecordPayment } from '@/lib/hooks/use-payments'
import { useDeals } from '@/lib/hooks/use-deals'
import { useOpenInstallments } from '@/lib/hooks/use-installments'
import { spreadPreview } from '@/lib/spread'
import { useFormatters } from '@/lib/hooks/use-formatters'

const METHODS = ['CASH', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER'] as const

interface Props {
  dealId?: string
  installmentId?: string | null
  defaultAmount?: number
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onClose?: () => void
}

export function RecordPaymentDialog({
  dealId,
  installmentId,
  defaultAmount,
  open = true,
  onOpenChange,
  onClose,
}: Props) {
  const t = useTranslations('payments')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { formatAmount, formatDate, formatNumber } = useFormatters()
  const record = useRecordPayment()

  const needsDealPicker = !dealId
  const [dealSearch, setDealSearch] = useState('')
  const dealsQuery = useDeals({
    page: 1,
    limit: 50,
    search: dealSearch.trim() || undefined,
  })

  const dealOptions: SearchableOption[] = useMemo(
    () =>
      (dealsQuery.data?.data ?? []).map((d) => ({
        value: d.id,
        label: `${d.customer?.fullName ?? d.id.slice(0, 8)} — ${d.unit?.unitNumber ?? ''}`.trim(),
        subtitle: d.unit?.project?.name,
        meta: formatAmount(d.netSaleValue),
      })),
    [dealsQuery.data, formatAmount],
  )

  const [selectedDealId, setSelectedDealId] = useState(dealId ?? '')
  const [submitError, setSubmitError] = useState('')
  // One key per dialog opening: a resubmit after a lost response cannot pay twice.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  const [form, setForm] = useState({
    amount: defaultAmount?.toString() ?? '',
    method: 'BANK_TRANSFER',
    referenceNumber: '',
    paidAt: new Date().toISOString().split('T')[0] ?? '',
    notes: '',
  })

  useEffect(() => {
    if (dealId) setSelectedDealId(dealId)
  }, [dealId])

  useEffect(() => {
    if (open) {
      setSubmitError('')
      setIdempotencyKey(crypto.randomUUID())
      setForm({
        amount: defaultAmount?.toString() ?? '',
        method: 'BANK_TRANSFER',
        referenceNumber: '',
        paidAt: new Date().toISOString().split('T')[0] ?? '',
        notes: '',
      })
      if (!dealId) setSelectedDealId('')
    }
  }, [open, defaultAmount, dealId])

  function handleOpenChange(next: boolean) {
    if (!next) {
      onClose?.()
    }
    onOpenChange?.(next)
  }

  const resolvedDealId = dealId ?? selectedDealId

  // A payment bigger than its installment carries over; without one, the user chooses.
  const open_ = useOpenInstallments(resolvedDealId).data ?? []
  const [spreadOpen, setSpreadOpen] = useState(false)
  const chosen = open_.find((i) => i.id === installmentId)
  const spread = installmentId
    ? !!chosen && Number(form.amount) > Number(chosen.remainingAmount)
    : spreadOpen && open_.length > 0
  const preview = spread ? spreadPreview(open_, Number(form.amount), installmentId) : null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!resolvedDealId || !form.amount) return
    setSubmitError('')
    try {
      await record.mutateAsync({
        idempotencyKey,
        dealId: resolvedDealId,
        installmentId: installmentId ?? undefined,
        spread: spread || undefined,
        amount: Number(form.amount),
        method: form.method,
        referenceNumber: form.referenceNumber || undefined,
        paidAt: new Date(form.paidAt).toISOString(),
        notes: form.notes || undefined,
      })
      handleOpenChange(false)
    } catch {
      setSubmitError(tErrors('saveFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('record')}</DialogTitle>
          <DialogDescription>{t('subtitle')}</DialogDescription>
        </DialogHeader>

        {submitError && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={submit} className="mt-4 space-y-4">
          {needsDealPicker && (
            <div className="space-y-1.5">
              <label htmlFor="payment-deal" className="text-xs font-medium text-muted-foreground">
                {t('deal')} *
              </label>
              <SearchableSelect
                id="payment-deal"
                options={dealOptions}
                value={selectedDealId}
                onChange={setSelectedDealId}
                onSearchChange={setDealSearch}
                loading={dealsQuery.isLoading}
                loadingLabel={tCommon('loading')}
                placeholder={t('selectDeal')}
                searchPlaceholder={t('searchDealPlaceholder')}
                emptyLabel={t('noDealsFound')}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="payment-amount" className="text-xs font-medium text-muted-foreground">
              {t('amount')} *
            </label>
            <input
              id="payment-amount"
              required
              dir="ltr"
              type="number"
              min={1}
              step="any"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {!installmentId && open_.length > 0 && (
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input type="checkbox" checked={spreadOpen} onChange={(e) => setSpreadOpen(e.target.checked)} className="h-4 w-4 rounded border-input accent-primary" />
              {t('spread')}
            </label>
          )}
          {preview && preview.parts.length > 0 && (
            <div aria-live="polite" className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
              <p className="mb-1 font-medium text-foreground">{t('spreadPreview')}</p>
              <ul className="max-h-32 space-y-0.5 overflow-y-auto text-muted-foreground tabular-nums">
                {preview.parts.map((p) => (
                  <li key={p.id} className="flex justify-between gap-3">
                    <span>#{formatNumber(p.number)} · {formatDate(p.dueDate)}</span>
                    <span>{formatAmount(p.amount)}</span>
                  </li>
                ))}
                {preview.left > 0 && (
                  <li className="flex justify-between gap-3">
                    <span>{t('spreadRest')}</span>
                    <span>{formatAmount(preview.left)}</span>
                  </li>
                )}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="payment-method" className="text-xs font-medium text-muted-foreground">
                {t('method')}
              </label>
              <select
                id="payment-method"
                value={form.method}
                onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {t(`methods.${m}`)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="payment-date" className="text-xs font-medium text-muted-foreground">
                {t('date')} *
              </label>
              <input
                id="payment-date"
                required
                dir="ltr"
                type="date"
                value={form.paidAt}
                onChange={(e) => setForm((f) => ({ ...f, paidAt: e.target.value }))}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="payment-ref" className="text-xs font-medium text-muted-foreground">
              {t('referenceLabel')}
            </label>
            <input
              id="payment-ref"
              type="text"
              dir="ltr"
              value={form.referenceNumber}
              onChange={(e) => setForm((f) => ({ ...f, referenceNumber: e.target.value }))}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="payment-notes" className="text-xs font-medium text-muted-foreground">
              {t('notes')}
            </label>
            <textarea
              id="payment-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              loading={record.isPending}
              disabled={!resolvedDealId || !form.amount}
            >
              {record.isPending ? t('recording') : t('record')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
