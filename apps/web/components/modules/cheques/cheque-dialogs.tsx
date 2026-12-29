'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/shared/searchable-select'
import { useDeals } from '@/lib/hooks/use-deals'
import { useInstallments } from '@/lib/hooks/use-installments'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { useChequeStatus, useCreateCheque, useReplaceCheque, type Cheque } from '@/lib/hooks/use-cheques'
import { getErrorMessage } from '@/lib/api'

const FIELD =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const LABEL = 'block space-y-1.5 text-xs font-medium text-muted-foreground'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in the user's own day

function useChequeError() {
  const t = useTranslations('cheques.failures')
  return (error: unknown) => {
    const code = getErrorMessage(error)
    return t(t.has(code) ? code : 'generic')
  }
}

function ErrorBox({ message }: { message: string }) {
  if (!message) return null
  return (
    <div role="alert" className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
      {message}
    </div>
  )
}

/** Adds a cheque, or the replacement for `replaces`. */
export function ChequeFormDialog({ replaces, onClose }: { replaces?: Cheque; onClose: () => void }) {
  const t = useTranslations('cheques')
  const tCommon = useTranslations('common')
  const { formatAmount, formatDate } = useFormatters()
  const toMessage = useChequeError()
  const create = useCreateCheque()
  const replace = useReplaceCheque()

  const [search, setSearch] = useState('')
  const deals = useDeals({ page: 1, limit: 50, search: search.trim() || undefined })
  const [dealId, setDealId] = useState('')
  const [installmentId, setInstallmentId] = useState('')
  const installments = useInstallments({ dealId: dealId || undefined, limit: 100 })
  const open = dealId ? (installments.data?.data ?? []).filter((i) => i.status !== 'PAID' && i.status !== 'CANCELLED') : []

  const [form, setForm] = useState({
    chequeNumber: '', bankName: replaces?.bankName ?? '', amount: replaces ? String(replaces.amount) : '', dueDate: today(),
  })
  const [error, setError] = useState('')
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const data = { ...form, amount: Number(form.amount), dueDate: new Date(form.dueDate).toISOString() }
    try {
      if (replaces) await replace.mutateAsync({ id: replaces.id, data })
      else await create.mutateAsync({ ...data, dealId, installmentId: installmentId || undefined })
      onClose()
    } catch (err) {
      setError(toMessage(err))
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{replaces ? t('replaceTitle', { number: replaces.chequeNumber }) : t('add')}</DialogTitle>
        </DialogHeader>
        <ErrorBox message={error} />
        <form onSubmit={submit} className="mt-4 space-y-4">
          {!replaces && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="cheque-deal" className="text-xs font-medium text-muted-foreground">{t('deal')} *</label>
                <SearchableSelect
                  id="cheque-deal"
                  options={(deals.data?.data ?? []).map((d) => ({
                    value: d.id,
                    label: `${d.customer?.fullName ?? d.id.slice(0, 8)} — ${d.unit?.unitNumber ?? ''}`,
                    subtitle: d.unit?.project?.name,
                    meta: formatAmount(d.netSaleValue),
                  }))}
                  value={dealId}
                  onChange={(v) => { setDealId(v); setInstallmentId('') }}
                  onSearchChange={setSearch}
                  loading={deals.isLoading}
                  loadingLabel={tCommon('loading')}
                  placeholder={t('selectDeal')}
                  searchPlaceholder={t('searchDeal')}
                  emptyLabel={t('noDeals')}
                />
              </div>
              <label className={LABEL}>
                {t('installment')}
                <select
                  value={installmentId}
                  className={FIELD}
                  onChange={(e) => {
                    const inst = open.find((i) => i.id === e.target.value)
                    setInstallmentId(e.target.value)
                    if (inst) setForm((f) => ({ ...f, amount: String(inst.remainingAmount), dueDate: inst.dueDate.slice(0, 10) }))
                  }}
                >
                  <option value="">{t('noInstallment')}</option>
                  {open.map((i) => (
                    <option key={i.id} value={i.id}>
                      {`#${i.installmentNumber} · ${formatDate(i.dueDate)} · ${formatAmount(i.remainingAmount)}`}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className={LABEL}>
              {t('number')} *
              <input required dir="ltr" maxLength={50} value={form.chequeNumber} onChange={set('chequeNumber')} className={FIELD} />
            </label>
            <label className={LABEL}>
              {t('bank')} *
              <input required maxLength={100} value={form.bankName} onChange={set('bankName')} className={FIELD} />
            </label>
            <label className={LABEL}>
              {t('amount')} *
              <input required dir="ltr" type="number" min="0.01" step="0.01" value={form.amount} onChange={set('amount')} className={FIELD} />
            </label>
            <label className={LABEL}>
              {t('dueDate')} *
              <input required dir="ltr" type="date" value={form.dueDate} onChange={set('dueDate')} className={FIELD} />
            </label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
            <Button type="submit" loading={create.isPending || replace.isPending} disabled={!replaces && !dealId}>
              {tCommon('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export type ChequeAction = 'DEPOSITED' | 'CLEARED' | 'BOUNCED' | 'CANCELLED'

/** Confirms one status change; clearing asks for the date, bouncing for the reason. */
export function ChequeStatusDialog({ cheque, action, onClose }: { cheque: Cheque; action: ChequeAction; onClose: () => void }) {
  const t = useTranslations('cheques')
  const tCommon = useTranslations('common')
  const { formatAmount } = useFormatters()
  const toMessage = useChequeError()
  const change = useChequeStatus()
  const [date, setDate] = useState(today)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const data = {
      status: action,
      ...(action === 'CLEARED' && { date: new Date(date).toISOString() }),
      ...(action === 'BOUNCED' && { reason }),
    }
    try {
      await change.mutateAsync({ id: cheque.id, data })
      onClose()
    } catch (err) {
      setError(toMessage(err))
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t(`actions.${action}`)}</DialogTitle>
        </DialogHeader>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('summary', { number: cheque.chequeNumber, amount: formatAmount(cheque.amount) })}
        </p>
        <ErrorBox message={error} />
        <form onSubmit={submit} className="mt-4 space-y-4">
          {action === 'CLEARED' && (
            <label className={LABEL}>
              {t('clearedOn')}
              <input required dir="ltr" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} className={FIELD} />
            </label>
          )}
          {action === 'BOUNCED' && (
            <label className={LABEL}>
              {t('bounceReason')} *
              <input required maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className={FIELD} />
            </label>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
            <Button type="submit" loading={change.isPending}>{tCommon('confirm')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
