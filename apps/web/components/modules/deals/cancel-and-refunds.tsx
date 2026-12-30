'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { useCancelDeal, useRecordRefund, useVoidRefund } from '@/lib/hooks/use-refunds'
import type { DealDetail } from '@/lib/types-20c'
import { useAuthStore } from '@/stores/auth.store'

const FIELD = 'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const LABEL = 'block space-y-1 text-xs font-medium text-muted-foreground'
const METHODS = ['CASH', 'BANK_TRANSFER', 'CHEQUE', 'CARD'] as const

type Action = { kind: 'cancel' } | { kind: 'refund' } | { kind: 'void'; refundId: string }

export function CancelAndRefunds({ deal }: { deal: DealDetail }) {
  const t = useTranslations('deals.refunds')
  const tPayments = useTranslations('payments')
  const { formatAmount, formatDate } = useFormatters()
  const { can } = useCan()
  const role = useAuthStore((s) => s.user?.role)
  const [action, setAction] = useState<Action | null>(null)

  const cancelled = deal.status === 'CANCELLED'
  // Mirrors the server: agents never change a deal's status.
  const mayCancel = !cancelled && deal.status !== 'COMPLETED' && role !== 'SALES_AGENT' && can('deals', 'update')
  const mayPay = can('payments', 'update')
  const sum = (list: { amount: string }[]) => list.reduce((total, x) => total + Math.round(Number(x.amount) * 100), 0)
  const left = (sum(deal.payments.filter((p) => p.status === 'COMPLETED')) - sum(deal.refunds)) / 100

  return (
    <>
      {mayCancel && (
        <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={() => setAction({ kind: 'cancel' })}>{t('cancelDeal')}</Button>
      )}

      {cancelled && (
        <section className="space-y-3 rounded-lg border border-border bg-card p-4">
          <h3 className="text-sm font-semibold text-foreground">{t('title')}</h3>
          <p className="text-sm text-muted-foreground tabular-nums">{t('left', { amount: formatAmount(left, { maximumFractionDigits: 2 }) })}</p>
          {deal.refunds.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-sm">
              <div>
                <p className="font-medium tabular-nums text-foreground">{formatAmount(r.amount, { maximumFractionDigits: 2 })}</p>
                <p className="text-xs text-muted-foreground">{tPayments(`methods.${r.method}`)} · {formatDate(r.paidAt)} · {r.reason}</p>
              </div>
              {mayPay && (
                <button type="button" onClick={() => setAction({ kind: 'void', refundId: r.id })} className="min-h-8 text-xs font-medium text-destructive underline-offset-4 hover:underline">{t('reverse')}</button>
              )}
            </div>
          ))}
          {mayPay && left > 0 && (
            <Button type="button" size="sm" onClick={() => setAction({ kind: 'refund' })}>{t('record')}</Button>
          )}
        </section>
      )}

      <Dialog open={!!action} onOpenChange={(open) => { if (!open) setAction(null) }}>
        <DialogContent className="max-w-md">
          {action && <ActionForm action={action} dealId={deal.id} max={left} onClose={() => setAction(null)} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

function ActionForm({ action, dealId, max, onClose }: { action: Action; dealId: string; max: number; onClose: () => void }) {
  const t = useTranslations('deals.refunds')
  const tPayments = useTranslations('payments')
  const tCommon = useTranslations('common')
  const cancel = useCancelDeal()
  const record = useRecordRefund()
  const voidRefund = useVoidRefund()
  const current = action.kind === 'cancel' ? cancel : action.kind === 'refund' ? record : voidRefund

  const [reason, setReason] = useState('')
  const [amount, setAmount] = useState(String(max))
  const [method, setMethod] = useState<(typeof METHODS)[number]>('BANK_TRANSFER')
  const [reference, setReference] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const error = (current.error as { response?: { data?: { message?: string; error?: string } } } | null)?.response?.data

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t(`${action.kind}Title`)}</DialogTitle>
      </DialogHeader>
      <p className="mt-2 text-sm text-muted-foreground">{t(`${action.kind}Hint`)}</p>
      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          const done = { onSuccess: onClose }
          if (action.kind === 'cancel') cancel.mutate({ id: dealId, reason }, done)
          else if (action.kind === 'void') voidRefund.mutate({ id: action.refundId, reason }, done)
          else record.mutate({ dealId, reason, method, amount: Number(amount), referenceNumber: reference || undefined, paidAt: new Date(`${date}T12:00:00Z`).toISOString() }, done)
        }}
      >
        {current.isError && <Alert tone="destructive">{error?.message ?? error?.error ?? t('failed')}</Alert>}
        {action.kind === 'refund' && (
          <>
            <label className={LABEL}>
              <span>{t('amount')} *</span>
              <input type="number" dir="ltr" required min="0.01" max={max} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={FIELD} />
            </label>
            <label className={LABEL}>
              <span>{t('method')}</span>
              <select value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className={FIELD}>
                {METHODS.map((m) => <option key={m} value={m}>{tPayments(`methods.${m}`)}</option>)}
              </select>
            </label>
            <label className={LABEL}>
              <span>{t('date')} *</span>
              <input type="date" dir="ltr" required value={date} onChange={(e) => setDate(e.target.value)} className={FIELD} />
            </label>
            <label className={LABEL}>
              <span>{t('reference')}</span>
              <input value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)} className={FIELD} />
            </label>
          </>
        )}
        <label className={LABEL}>
          <span>{t('reason')} *</span>
          <textarea required minLength={3} maxLength={500} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
          <Button type="submit" variant={action.kind === 'refund' ? 'primary' : 'destructive'} disabled={reason.trim().length < 3} loading={current.isPending}>{t(`${action.kind}Submit`)}</Button>
        </DialogFooter>
      </form>
    </>
  )
}
