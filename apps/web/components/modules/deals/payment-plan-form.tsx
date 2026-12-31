'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { DealDetail } from '@/lib/types-20c'

const FIELD = 'h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** The installment schedule of a sale that does not have one yet. */
export function PaymentPlanForm({ deal }: { deal: DealDetail }) {
  const t = useTranslations('deals.plan')
  const { formatAmount } = useFormatters()
  const { can } = useCan()
  const qc = useQueryClient()
  const [down, setDown] = useState('')
  const [handover, setHandover] = useState('')
  const [count, setCount] = useState('')
  const [months, setMonths] = useState('3')
  const [start, setStart] = useState('')

  const total = Number(deal.netSaleValue)
  const rest = total - Number(down) - Number(handover)
  const n = Number(count)
  const valid = Number.isInteger(n) && n > 0 && n <= 360 && rest > 0 && Number(down) >= 0 && Number(handover) >= 0 && !!start

  const create = useMutation({
    mutationFn: () => api.post('/api/v1/payment-plans', {
      dealId: deal.id, totalAmount: total, downPayment: Number(down), handoverAmount: Number(handover),
      installmentCount: n, frequencyMonths: Number(months), startDate: new Date(`${start}T12:00:00Z`).toISOString(), fullSchedule: true,
    }),
    onSuccess: () => {
      for (const key of ['deals', 'installments']) void qc.invalidateQueries({ queryKey: [key] })
    },
  })

  if (deal.paymentPlan || deal.installments.length > 0 || deal.status === 'CANCELLED' || deal.status === 'COMPLETED' || !can('payment-plans', 'manage')) return null

  const error = (create.error as { response?: { data?: { error?: string; message?: string } } } | null)?.response?.data

  return (
    <form
      className="space-y-3 rounded-lg border border-border bg-card p-4"
      aria-label={t('title')}
      onSubmit={(e) => { e.preventDefault(); if (valid) create.mutate() }}
    >
      <h3 className="text-sm font-semibold text-foreground">{t('title')}</h3>
      <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <label className="space-y-1"><span>{t('down')}</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className={FIELD} value={down} onChange={(e) => setDown(e.target.value)} />
        </label>
        <label className="space-y-1"><span>{t('handover')}</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className={FIELD} value={handover} onChange={(e) => setHandover(e.target.value)} />
        </label>
        <label className="space-y-1"><span>{t('count')}</span>
          <input type="number" min="1" max="360" step="1" required className={FIELD} value={count} onChange={(e) => setCount(e.target.value)} />
        </label>
        <label className="space-y-1"><span>{t('every')}</span>
          <select className={FIELD} value={months} onChange={(e) => setMonths(e.target.value)}>
            {[1, 3, 6, 12].map((m) => <option key={m} value={m}>{t(`months.${m}`)}</option>)}
          </select>
        </label>
        <label className="space-y-1"><span>{t('first')}</span>
          <input type="date" required className={FIELD} value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
      </div>
      {valid && <p className="text-sm tabular-nums text-muted-foreground">{t('each', { count: n, amount: formatAmount(rest / n) })}</p>}
      {Number(deal.reservation?.reservationAmount) > 0 && (
        <p className="text-sm text-muted-foreground">{t('deposit', { amount: formatAmount(deal.reservation!.reservationAmount!) })}</p>
      )}
      {create.isError && <Alert tone="destructive">{error?.message ?? error?.error ?? t('failed')}</Alert>}
      <Button type="submit" disabled={!valid || create.isPending}>{t('create')}</Button>
    </form>
  )
}
