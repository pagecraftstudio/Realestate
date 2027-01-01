'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useCan } from '@/lib/hooks/use-can'
import { useCustomers } from '@/lib/hooks/use-customers'
import { useFormatters } from '@/lib/hooks/use-formatters'

type Transfers = {
  blockers: string[]
  fee: string
  history: { id: string; status: 'PENDING' | 'APPROVED' | 'REJECTED'; fee: string; createdAt: string; decidedAt: string | null; fromCustomer: { fullName: string }; toCustomer: { fullName: string } }[]
}
const FIELD = 'min-h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground'

export function TransferSection({ dealId }: { dealId: string }) {
  const t = useTranslations('deals.transfer')
  const { formatDate, formatNumber } = useFormatters()
  const { can } = useCan()
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [buyer, setBuyer] = useState('')
  const [reference, setReference] = useState('')
  const { data, isError } = useQuery({ queryKey: ['transfers', dealId], queryFn: async () => (await api.get<Transfers>(`/api/v1/transfers/deals/${dealId}`)).data })
  const customers = useCustomers({ search, limit: 20 })
  const run = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => { setOpen(false); setBuyer(''); setReference('') },
    // The owner may have changed, so the whole deal is read again.
    onSettled: () => Promise.all([['transfers', dealId], ['deals']].map((queryKey) => qc.invalidateQueries({ queryKey }))),
  })

  if (isError) return <Alert tone="destructive">{t('loadFailed')}</Alert>
  if (!data) return null
  const amount = (v: string) => formatNumber(Number(v), { maximumFractionDigits: 2 })
  const pending = data.history.find((h) => h.status === 'PENDING')
  const cancelled = data.blockers.includes('cancelled')
  const problem = (run.error as { response?: { data?: { error?: string } } } | null)?.response?.data?.error

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm text-foreground">
      <h3 className="font-semibold">{t('title')}</h3>
      {run.isError && <Alert tone="destructive">{problem ?? t('failed')}</Alert>}
      {data.history.map((h) => (
        <p key={h.id} className="border-t border-border pt-2">
          <bdi>{h.fromCustomer.fullName}</bdi> {t('to')} <bdi>{h.toCustomer.fullName}</bdi> · {t(`statuses.${h.status}`)} · {formatDate(h.decidedAt ?? h.createdAt)} · {t('fee')} <bdi>{amount(h.fee)}</bdi>
        </p>
      ))}
      {!cancelled && data.blockers.length > 0 && (
        <ul className="list-disc ps-5 text-warning">
          {data.blockers.map((b) => <li key={b}>{t(`blockers.${b}`)}</li>)}
        </ul>
      )}

      {pending && can('settings', 'update') && (
        <div className="space-y-2">
          <p className="text-muted-foreground">{t('approveNote')}</p>
          <div className="flex flex-wrap gap-2">
            {Number(pending.fee) > 0 && <input className={FIELD} value={reference} maxLength={100} aria-label={t('receipt')} placeholder={t('receipt')} onChange={(e) => setReference(e.target.value)} />}
            <Button type="button" disabled={run.isPending || data.blockers.length > 0 || (Number(pending.fee) > 0 && !reference.trim())} onClick={() => run.mutate(() => api.post(`/api/v1/transfers/${pending.id}/decide`, { approve: true, feeReference: reference }))}>{t('approve')}</Button>
            <Button type="button" variant="outline" disabled={run.isPending} onClick={() => run.mutate(() => api.post(`/api/v1/transfers/${pending.id}/decide`, { approve: false }))}>{t('reject')}</Button>
          </div>
        </div>
      )}

      {!pending && !cancelled && can('deals', 'update') && (open ? (
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run.mutate(() => api.post(`/api/v1/transfers/deals/${dealId}`, { toCustomerId: buyer })) }}>
          <p className="text-muted-foreground">{t('help', { fee: amount(data.fee) })}</p>
          <div className="flex flex-wrap gap-2">
            <input type="search" className={FIELD} value={search} aria-label={t('search')} placeholder={t('search')} onChange={(e) => { setSearch(e.target.value); setBuyer('') }} />
            <select className={FIELD} required value={buyer} aria-label={t('newBuyer')} onChange={(e) => setBuyer(e.target.value)}>
              <option value="">{t('newBuyer')}</option>
              {customers.data?.data.map((c) => <option key={c.id} value={c.id}>{c.fullName} {c.phone}</option>)}
            </select>
            <Button type="submit" loading={run.isPending}>{t('send')}</Button>
          </div>
        </form>
      ) : <Button type="button" variant="outline" onClick={() => setOpen(true)}>{t('start')}</Button>)}
    </section>
  )
}
