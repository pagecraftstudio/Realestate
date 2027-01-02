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

type Due = { id: string; dueDate: string; amount: string; paidAt: string | null }
type Lease = {
  id: string; startDate: string; endDate: string; noticeBy: string; endedAt: string | null
  rent: string; deposit: string; depositReturned: string | null; registryNumber: string | null
  tenant: { fullName: string; phone: string | null }; dues: Due[]
}
const METHODS = ['CASH', 'BANK_TRANSFER', 'CHEQUE', 'CARD'] as const
const EMPTY = { tenantId: '', startDate: '', months: '12', frequency: 'MONTHLY', rent: '', deposit: '0', registryNumber: '', noticeDays: '90' }
const FIELD = 'min-h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground'

export function LeaseSection({ dealId, cancelled }: { dealId: string; cancelled: boolean }) {
  const t = useTranslations('deals.lease')
  const tMethods = useTranslations('payments.methods')
  const { formatDate, formatNumber } = useFormatters()
  const { can } = useCan()
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(EMPTY)
  const [method, setMethod] = useState<(typeof METHODS)[number]>('CASH')
  const [reference, setReference] = useState('')
  const [lastDay, setLastDay] = useState('')
  const [confirming, setConfirming] = useState('')
  const list = useQuery({ queryKey: ['leases', dealId], queryFn: async () => (await api.get<Lease[]>(`/api/v1/leases/deals/${dealId}`)).data })
  const customers = useCustomers({ search, limit: 20 })
  const run = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSettled: () => qc.invalidateQueries({ queryKey: ['leases'] }),
  })

  if (list.isError) return <Alert tone="destructive">{t('loadFailed')}</Alert>
  if (!list.data) return null
  const amount = (v: string) => formatNumber(Number(v), { maximumFractionDigits: 2 })
  const set = (change: Partial<typeof EMPTY>) => setForm({ ...form, ...change })
  const running = list.data.find((l) => !l.endedAt)
  const problem = (run.error as { response?: { data?: { error?: string } } } | null)?.response?.data?.error

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm text-foreground">
      <h3 className="font-semibold">{t('title')}</h3>
      {run.isError && <Alert tone="destructive">{problem ?? t('failed')}</Alert>}
      {!list.data.length && <p className="text-muted-foreground">{t('empty')}</p>}
      {list.data.map((l) => (
        <details key={l.id} open={!l.endedAt} className="border-t border-border pt-2">
          <summary className="cursor-pointer">
            <bdi>{l.tenant.fullName}</bdi> · {formatDate(l.startDate)} – {formatDate(l.endDate)}{l.endedAt && ` · ${t('ended')}`}
          </summary>
          <p className="py-1 text-muted-foreground">
            {t('rent')} <bdi>{amount(l.rent)}</bdi> · {t('deposit')} <bdi>{amount(l.deposit)}</bdi>
            {l.registryNumber && <> · {t('registry')} <bdi>{l.registryNumber}</bdi></>}
            {!l.endedAt && <> · {t('noticeBy', { date: formatDate(l.noticeBy) })}</>}
          </p>
          {l.endedAt && Number(l.deposit) > 0 && (
            <Deposit lease={l} edit={can('payments', 'create')} busy={run.isPending} save={(returned) => run.mutate(() => api.post(`/api/v1/leases/${l.id}/deposit`, { returned }))} />
          )}
          {l.dues.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
              <span>{formatDate(d.dueDate)} · <bdi className="tabular-nums">{amount(d.amount)}</bdi>{d.paidAt && ` · ${t('paid')}`}</span>
              {can('payments', 'create') && (d.paidAt ? (
                <Button type="button" variant="ghost" disabled={run.isPending} onClick={() => { if (confirming !== d.id) return setConfirming(d.id); setConfirming(''); run.mutate(() => api.post(`/api/v1/leases/dues/${d.id}/undo`)) }}>
                  {confirming === d.id ? t('confirm') : t('undo')}
                </Button>
              ) : (
                <Button type="button" variant="outline" disabled={run.isPending} onClick={() => run.mutate(() => api.post(`/api/v1/leases/dues/${d.id}/pay`, { method, reference }))}>{t('markPaid')}</Button>
              ))}
            </div>
          ))}
        </details>
      ))}

      {list.data.some((l) => l.dues.some((d) => !d.paidAt)) && can('payments', 'create') && (
        <div className="flex flex-wrap gap-2">
          <select className={FIELD} value={method} aria-label={t('method')} onChange={(e) => setMethod(e.target.value as (typeof METHODS)[number])}>
            {METHODS.map((m) => <option key={m} value={m}>{tMethods(m)}</option>)}
          </select>
          <input className={FIELD} value={reference} maxLength={100} aria-label={t('reference')} placeholder={t('reference')} onChange={(e) => setReference(e.target.value)} />
        </div>
      )}

      {running && can('deals', 'update') && (
        <form className="flex flex-wrap items-end gap-2 border-t border-border pt-3" onSubmit={(e) => {
          e.preventDefault()
          if (confirming !== running.id) return setConfirming(running.id)
          setConfirming('')
          run.mutate(() => api.post(`/api/v1/leases/${running.id}/end`, { endDate: lastDay }))
        }}>
          <label className="text-xs text-muted-foreground">{t('lastDay')}<input type="date" required min={running.startDate.slice(0, 10)} max={running.endDate.slice(0, 10)} className={`${FIELD} block`} value={lastDay} onChange={(e) => setLastDay(e.target.value)} /></label>
          <Button type="submit" variant="outline" disabled={run.isPending}>{confirming === running.id ? t('confirm') : t('end')}</Button>
        </form>
      )}

      {!running && !cancelled && can('deals', 'update') && (open ? (
        <form className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2" onSubmit={(e) => {
          e.preventDefault()
          run.mutate(async () => { await api.post(`/api/v1/leases/deals/${dealId}`, form); setForm(EMPTY); setOpen(false) })
        }}>
          <p className="text-muted-foreground sm:col-span-2">{t('help')}</p>
          <input type="search" className={FIELD} value={search} aria-label={t('search')} placeholder={t('search')} onChange={(e) => { setSearch(e.target.value); set({ tenantId: '' }) }} />
          <select className={FIELD} required value={form.tenantId} aria-label={t('tenant')} onChange={(e) => set({ tenantId: e.target.value })}>
            <option value="">{t('tenant')}</option>
            {customers.data?.data.map((c) => <option key={c.id} value={c.id}>{c.fullName} {c.phone}</option>)}
          </select>
          <label className="text-xs text-muted-foreground">{t('start')}<input type="date" required className={`${FIELD} block w-full`} value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} /></label>
          <label className="text-xs text-muted-foreground">{t('months')}<input type="number" min={1} max={120} required className={`${FIELD} block w-full`} value={form.months} onChange={(e) => set({ months: e.target.value })} /></label>
          <label className="text-xs text-muted-foreground">{t('frequency')}
            <select className={`${FIELD} block w-full`} value={form.frequency} onChange={(e) => set({ frequency: e.target.value })}>
              {(['MONTHLY', 'QUARTERLY', 'YEARLY'] as const).map((f) => <option key={f} value={f}>{t(`frequencies.${f}`)}</option>)}
            </select>
          </label>
          <label className="text-xs text-muted-foreground">{t('rentEach')}<input inputMode="decimal" required className={`${FIELD} block w-full`} value={form.rent} onChange={(e) => set({ rent: e.target.value })} /></label>
          <label className="text-xs text-muted-foreground">{t('deposit')}<input inputMode="decimal" required className={`${FIELD} block w-full`} value={form.deposit} onChange={(e) => set({ deposit: e.target.value })} /></label>
          <label className="text-xs text-muted-foreground">{t('noticeDays')}<input type="number" min={0} max={365} required className={`${FIELD} block w-full`} value={form.noticeDays} onChange={(e) => set({ noticeDays: e.target.value })} /></label>
          <input className={`${FIELD} sm:col-span-2`} maxLength={100} value={form.registryNumber} aria-label={t('registry')} placeholder={t('registry')} onChange={(e) => set({ registryNumber: e.target.value })} />
          <div className="sm:col-span-2"><Button type="submit" loading={run.isPending}>{t('save')}</Button></div>
        </form>
      ) : <Button type="button" variant="outline" onClick={() => setOpen(true)}>{t('add')}</Button>)}
    </section>
  )
}

function Deposit({ lease, edit, busy, save }: { lease: Lease; edit: boolean; busy: boolean; save: (returned: string) => void }) {
  const t = useTranslations('deals.lease')
  const [returned, setReturned] = useState(lease.depositReturned ?? '')

  return (
    <form className="flex flex-wrap items-end gap-2 py-1" onSubmit={(e) => { e.preventDefault(); save(returned) }}>
      <label className="text-xs text-muted-foreground">
        {t('returned')}
        <input className={`${FIELD} block`} required readOnly={!edit} inputMode="decimal" pattern="\d{1,12}(\.\d{1,2})?" value={returned} onChange={(e) => setReturned(e.target.value)} />
      </label>
      {edit && <Button type="submit" variant="outline" disabled={busy}>{t('saveReturned')}</Button>}
    </form>
  )
}
