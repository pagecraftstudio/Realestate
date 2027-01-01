'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useCan } from '@/lib/hooks/use-can'
import { useChargeTypes } from '@/lib/hooks/use-charge-types'
import { useFormatters } from '@/lib/hooks/use-formatters'

type Charge = { id: string; name: string; amount: string; dueDate: string; paidAt: string | null }
const METHODS = ['CASH', 'BANK_TRANSFER', 'CHEQUE', 'CARD'] as const
const FIELD = 'min-h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground'

export function ChargesSection({ dealId, cancelled }: { dealId: string; cancelled: boolean }) {
  const t = useTranslations('deals.charges')
  const tMethods = useTranslations('payments.methods')
  const { formatDate, formatNumber } = useFormatters()
  const { can } = useCan()
  const qc = useQueryClient()
  const mayRead = can('payments', 'read')
  const edit = can('payments', 'create')
  const types = useChargeTypes(mayRead)
  const list = useQuery({ queryKey: ['charges', dealId], queryFn: async () => (await api.get<Charge[]>(`/api/v1/charges/deals/${dealId}`)).data, enabled: mayRead })
  const [typeId, setTypeId] = useState('')
  const [firstDue, setFirstDue] = useState('')
  const [count, setCount] = useState('1')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<(typeof METHODS)[number]>('CASH')
  const [reference, setReference] = useState('')
  const [confirming, setConfirming] = useState('')
  const run = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSettled: () => qc.invalidateQueries({ queryKey: ['charges', dealId] }),
  })

  if (!mayRead) return null
  const repeats = types.data?.find((x) => x.id === typeId)?.frequency !== 'ONCE'
  const problem = (run.error as { response?: { data?: { error?: string } } } | null)?.response?.data?.error

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm">
      <h3 className="font-semibold text-foreground">{t('title')}</h3>
      {(run.isError || list.isError) && <Alert tone="destructive">{t(problem?.includes('area') ? 'noArea' : 'failed')}</Alert>}
      {list.data?.length === 0 && <p className="text-muted-foreground">{t('empty')}</p>}
      {list.data?.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-foreground">
          <span><bdi>{c.name}</bdi> · {formatDate(c.dueDate)} · <bdi className="tabular-nums">{formatNumber(Number(c.amount), { maximumFractionDigits: 2 })}</bdi>{c.paidAt && ` · ${t('paid')}`}</span>
          {edit && (
            <span className="flex gap-2">
              {!c.paidAt && <Button type="button" variant="outline" disabled={run.isPending} onClick={() => run.mutate(() => api.post(`/api/v1/charges/${c.id}/pay`, { method, reference }))}>{t('markPaid')}</Button>}
              <Button type="button" variant="ghost" disabled={run.isPending} onClick={() => { if (confirming !== c.id) return setConfirming(c.id); setConfirming(''); run.mutate(() => api.post(`/api/v1/charges/${c.id}/undo`)) }}>
                {confirming === c.id ? t('confirm') : c.paidAt ? t('undoPayment') : t('cancel')}
              </Button>
            </span>
          )}
        </div>
      ))}
      {edit && list.data?.some((c) => !c.paidAt) && (
        <div className="flex flex-wrap gap-2">
          <select className={FIELD} value={method} aria-label={t('method')} onChange={(e) => setMethod(e.target.value as (typeof METHODS)[number])}>
            {METHODS.map((m) => <option key={m} value={m}>{tMethods(m)}</option>)}
          </select>
          <input className={FIELD} value={reference} maxLength={100} aria-label={t('reference')} placeholder={t('reference')} onChange={(e) => setReference(e.target.value)} />
        </div>
      )}
      {edit && !cancelled && (types.data?.length ? (
        <form
          className="flex flex-wrap items-end gap-2 border-t border-border pt-3"
          onSubmit={(e) => { e.preventDefault(); run.mutate(() => api.post(`/api/v1/charges/deals/${dealId}`, { typeId, firstDue, count: repeats ? Number(count) : 1, amount: amount || undefined })) }}
        >
          <select className={FIELD} required value={typeId} aria-label={t('type')} onChange={(e) => setTypeId(e.target.value)}>
            <option value="">{t('type')}</option>
            {types.data.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <label className="text-xs text-muted-foreground">{t('firstDue')}<input type="date" required className={`${FIELD} block`} value={firstDue} onChange={(e) => setFirstDue(e.target.value)} /></label>
          {repeats && <label className="text-xs text-muted-foreground">{t('count')}<input type="number" min={1} max={60} required className={`${FIELD} block w-24`} value={count} onChange={(e) => setCount(e.target.value)} /></label>}
          <input className={FIELD} inputMode="decimal" value={amount} aria-label={t('amount')} placeholder={t('amount')} onChange={(e) => setAmount(e.target.value)} />
          <Button type="submit" loading={run.isPending}>{t('add')}</Button>
        </form>
      ) : <p className="text-muted-foreground">{t('noTypes')}</p>)}
    </section>
  )
}
