'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/shared/searchable-select'
import { useCreateOffer } from '@/lib/hooks/use-offers'
import { useLeads } from '@/lib/hooks/use-leads'
import { useCustomers } from '@/lib/hooks/use-customers'
import { useUnits } from '@/lib/hooks/use-units'
import { useFormatters } from '@/lib/hooks/use-formatters'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const inputCls =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const labelCls = 'mb-1 block text-xs font-medium text-muted-foreground'

export function OfferFormDialog({ open, onOpenChange }: Props) {
  const t = useTranslations('offers')
  const tCommon = useTranslations('common')
  const { formatAmount } = useFormatters()
  const create = useCreateOffer()
  const { data: leadsData, isLoading: leadsLoading } = useLeads({ limit: 100 })
  const { data: customersData, isLoading: customersLoading } = useCustomers({ limit: 100 })
  const { data: unitsData, isLoading: unitsLoading } = useUnits({ limit: 100 })

  const [clientType, setClientType] = useState<'lead' | 'customer'>('lead')
  const [leadId, setLeadId] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [unitId, setUnitId] = useState('')
  const [offeredPrice, setOfferedPrice] = useState('')
  const [downPayment, setDownPayment] = useState('')
  const [installmentCount, setInstallmentCount] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setClientType('lead')
    setLeadId('')
    setCustomerId('')
    setUnitId('')
    setOfferedPrice('')
    setDownPayment('')
    setInstallmentCount('')
    setExpiresAt('')
    setPaymentNotes('')
    setNotes('')
    setError('')
  }, [open])

  const leadOptions = useMemo(
    () =>
      (leadsData?.data ?? []).map((l) => ({
        value: l.id,
        label: l.fullName,
        subtitle: l.phone ?? l.email ?? undefined,
      })),
    [leadsData],
  )
  const customerOptions = useMemo(
    () =>
      (customersData?.data ?? []).map((c) => ({
        value: c.id,
        label: c.fullName,
        subtitle: c.phone ?? c.email ?? undefined,
      })),
    [customersData],
  )
  const unitOptions = useMemo(
    () =>
      (unitsData?.data ?? []).map((u) => ({
        value: u.id,
        label: `${u.unitNumber}${u.project?.name ? ` · ${u.project.name}` : ''}`,
        meta: formatAmount(u.price),
      })),
    [unitsData, formatAmount],
  )

  function handleUnitChange(nextId: string) {
    setUnitId(nextId)
    if (!offeredPrice && nextId) {
      const unit = unitsData?.data?.find((u) => u.id === nextId)
      if (unit?.price != null) setOfferedPrice(String(unit.price))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (clientType === 'lead' && !leadId) {
      setError(t('errors.clientRequired'))
      return
    }
    if (clientType === 'customer' && !customerId) {
      setError(t('errors.clientRequired'))
      return
    }
    if (!unitId) {
      setError(t('errors.unitRequired'))
      return
    }
    const price = Number(offeredPrice)
    if (!price || price <= 0) {
      setError(t('errors.priceRequired'))
      return
    }

    try {
      await create.mutateAsync({
        ...(clientType === 'lead' ? { leadId } : { customerId }),
        unitId,
        offeredPrice: price,
        ...(downPayment ? { downPayment: Number(downPayment) } : {}),
        ...(installmentCount ? { installmentCount: Number(installmentCount) } : {}),
        ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
        ...(paymentNotes.trim() ? { paymentNotes: paymentNotes.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      })
      onOpenChange(false)
    } catch {
      setError(t('errors.createFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('newOffer')}</DialogTitle>
        </DialogHeader>

        {error && (
          <div role="alert" className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <span className={labelCls}>{t('fields.clientType')}</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(['lead', 'customer'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setClientType(kind)}
                  className={`h-9 rounded-md border text-xs font-medium transition-colors ${
                    clientType === kind
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {t(`fields.${kind}`)}
                </button>
              ))}
            </div>
          </div>

          {clientType === 'lead' ? (
            <div>
              <label className={labelCls}>{t('fields.lead')} *</label>
              <SearchableSelect
                options={leadOptions}
                value={leadId}
                onChange={setLeadId}
                placeholder={t('fields.selectLead')}
                searchPlaceholder={tCommon('searchOptions')}
                emptyLabel={tCommon('noMatches')}
                loading={leadsLoading}
                loadingLabel={tCommon('loading')}
              />
            </div>
          ) : (
            <div>
              <label className={labelCls}>{t('fields.customer')} *</label>
              <SearchableSelect
                options={customerOptions}
                value={customerId}
                onChange={setCustomerId}
                placeholder={t('fields.selectCustomer')}
                searchPlaceholder={tCommon('searchOptions')}
                emptyLabel={tCommon('noMatches')}
                loading={customersLoading}
                loadingLabel={tCommon('loading')}
              />
            </div>
          )}

          <div>
            <label className={labelCls}>{t('fields.unit')} *</label>
            <SearchableSelect
              options={unitOptions}
              value={unitId}
              onChange={handleUnitChange}
              placeholder={t('fields.selectUnit')}
              searchPlaceholder={tCommon('searchOptions')}
              emptyLabel={tCommon('noMatches')}
              loading={unitsLoading}
              loadingLabel={tCommon('loading')}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="offer-price" className={labelCls}>
                {t('fields.offeredPrice')} *
              </label>
              <input
                id="offer-price"
                type="number"
                dir="ltr"
                min={1}
                step="any"
                value={offeredPrice}
                onChange={(e) => setOfferedPrice(e.target.value)}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="offer-downPayment" className={labelCls}>
                {t('fields.downPayment')}
              </label>
              <input
                id="offer-downPayment"
                type="number"
                dir="ltr"
                min={0}
                step="any"
                value={downPayment}
                onChange={(e) => setDownPayment(e.target.value)}
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="offer-installments" className={labelCls}>
                {t('fields.installmentCount')}
              </label>
              <input
                id="offer-installments"
                type="number"
                dir="ltr"
                min={1}
                value={installmentCount}
                onChange={(e) => setInstallmentCount(e.target.value)}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="offer-expires" className={labelCls}>
                {t('fields.expiresAt')}
              </label>
              <input
                id="offer-expires"
                type="date"
                dir="ltr"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="offer-paymentNotes" className={labelCls}>
              {t('fields.paymentNotes')}
            </label>
            <input
              id="offer-paymentNotes"
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="offer-notes" className={labelCls}>
              {t('fields.notes')}
            </label>
            <textarea
              id="offer-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? t('creating') : t('createOffer')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
