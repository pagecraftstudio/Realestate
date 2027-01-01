'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/shared/page-header'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { waLink } from '@/lib/whatsapp'

const STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const
type Status = (typeof STATUSES)[number]
type Request = {
  id: string; description: string; status: Status; vendor: string | null; visitOn: string | null; cost: string | null; reply: string | null; createdAt: string
  deal: { customer: { fullName: string; phone: string | null }; unit: { unitNumber: string; project: { name: string } } }
}
type Vendor = { name: string; phone: string; trade: string }
const FIELD = 'min-h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground'

export function MaintenanceClient() {
  const t = useTranslations('units.maintenance')
  const [status, setStatus] = useState<Status>('OPEN')
  const list = useQuery({
    queryKey: ['maintenance', status],
    queryFn: async () => (await api.get<Request[]>(`/api/v1/maintenance?status=${status}`)).data,
  })
  const vendors = useQuery({ queryKey: ['maintenance-vendors'], queryFn: async () => (await api.get<Vendor[]>('/api/v1/maintenance/vendors')).data })

  return (
    <div className="space-y-4">
      <PageHeader title={t('title')} />
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Button key={s} type="button" variant={s === status ? 'primary' : 'outline'} aria-pressed={s === status} onClick={() => setStatus(s)}>
            {t(`statuses.${s}`)}
          </Button>
        ))}
      </div>
      {list.isError && <Alert tone="destructive">{t('loadFailed')}</Alert>}
      {list.isLoading && <p role="status" className="text-sm text-muted-foreground">{t('loading')}</p>}
      {list.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('empty')}</p>}
      {list.data?.map((r) => <Card key={r.id} request={r} vendors={vendors.data ?? []} />)}
      {vendors.data && <Vendors vendors={vendors.data} />}
    </div>
  )
}

function Vendors({ vendors }: { vendors: Vendor[] }) {
  const t = useTranslations('units.maintenance')
  const qc = useQueryClient()
  const empty = { name: '', phone: '', trade: '' }
  const [form, setForm] = useState(empty)
  const save = useMutation({
    mutationFn: (next: Vendor[]) => api.put('/api/v1/maintenance/vendors', next),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['maintenance-vendors'] }),
  })

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm">
      <h2 className="font-semibold text-foreground">{t('vendors')}</h2>
      {vendors.map((v, i) => (
        <div key={i} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-foreground">
          <span><bdi>{v.name}</bdi>{v.trade && <> · <bdi>{v.trade}</bdi></>}{v.phone && <> · <span dir="ltr">{v.phone}</span></>}</span>
          <Button type="button" variant="ghost" disabled={save.isPending} onClick={() => save.mutate(vendors.filter((_, n) => n !== i))}>{t('remove')}</Button>
        </div>
      ))}
      <form className="grid gap-2 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); save.mutate([...vendors, form], { onSuccess: () => setForm(empty) }) }}>
        <input className={FIELD} required minLength={2} maxLength={200} value={form.name} aria-label={t('vendorName')} placeholder={t('vendorName')} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className={FIELD} type="tel" maxLength={30} value={form.phone} aria-label={t('vendorPhone')} placeholder={t('vendorPhone')} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <input className={FIELD} maxLength={60} value={form.trade} aria-label={t('trade')} placeholder={t('trade')} onChange={(e) => setForm({ ...form, trade: e.target.value })} />
        <Button type="submit" loading={save.isPending}>{t('addVendor')}</Button>
      </form>
      {save.isError && <Alert tone="destructive">{t('failed')}</Alert>}
    </section>
  )
}

function Card({ request, vendors }: { request: Request; vendors: Vendor[] }) {
  const t = useTranslations('units.maintenance')
  const { formatDate } = useFormatters()
  const qc = useQueryClient()
  const [status, setStatus] = useState(request.status)
  const [vendor, setVendor] = useState(request.vendor ?? '')
  const [reply, setReply] = useState(request.reply ?? '')
  const [visitOn, setVisitOn] = useState(request.visitOn?.slice(0, 10) ?? '')
  const [cost, setCost] = useState(request.cost ?? '')
  const save = useMutation({
    mutationFn: () => api.patch(`/api/v1/maintenance/${request.id}`, { status, vendor, reply, visitOn: visitOn || null, cost: cost || null }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['maintenance'] }),
  })
  const { unit, customer } = request.deal
  const names = vendors.map((v) => v.name)
  const phone = vendors.find((v) => v.name === vendor)?.phone
  // The buyer's name and number are left out on purpose; staff add them if the vendor needs them.
  const order = [t('workOrder'), `${unit.unitNumber} · ${unit.project.name}`, request.description, visitOn && `${t('visitOn')}: ${formatDate(visitOn)}`].filter(Boolean).join('\n')

  return (
    <form className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
      <div>
        <p className="font-semibold text-foreground" dir="auto">{unit.unitNumber} · {unit.project.name}</p>
        <p className="text-muted-foreground">
          <bdi>{customer.fullName}</bdi> {customer.phone && <a href={`tel:${customer.phone}`} dir="ltr" className="text-primary">{customer.phone}</a>} · {formatDate(request.createdAt)}
        </p>
      </div>
      <p className="whitespace-pre-wrap text-foreground" dir="auto">{request.description}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <select className={FIELD} value={status} aria-label={t('status')} onChange={(e) => setStatus(e.target.value as Status)}>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
        </select>
        <select className={FIELD} value={vendor} aria-label={t('vendor')} onChange={(e) => setVendor(e.target.value)}>
          <option value="">{t('vendor')}</option>
          {(vendor && !names.includes(vendor) ? [vendor, ...names] : names).map((n, i) => <option key={i} value={n}>{n}</option>)}
        </select>
        <label className="text-xs text-muted-foreground">{t('visitOn')}<input type="date" className={FIELD} value={visitOn} onChange={(e) => setVisitOn(e.target.value)} /></label>
        <label className="text-xs text-muted-foreground">{t('cost')}<input inputMode="decimal" pattern="\d{1,12}(\.\d{1,2})?" className={FIELD} value={cost} onChange={(e) => setCost(e.target.value)} /></label>
      </div>
      <textarea className={`${FIELD} py-2`} rows={2} value={reply} maxLength={1000} aria-label={t('reply')} placeholder={t('reply')} onChange={(e) => setReply(e.target.value)} />
      {save.isError && <Alert tone="destructive">{t('failed')}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={save.isPending}>{t('save')}</Button>
        {phone && <a className="inline-flex min-h-9 items-center font-medium text-primary underline-offset-4 hover:underline" href={waLink(phone, order)} target="_blank" rel="noreferrer">{t('sendOrder')}</a>}
      </div>
    </form>
  )
}
