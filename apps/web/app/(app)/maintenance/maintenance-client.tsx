'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/shared/page-header'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useFormatters } from '@/lib/hooks/use-formatters'

const STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const
type Status = (typeof STATUSES)[number]
type Request = {
  id: string; description: string; status: Status; vendor: string | null; reply: string | null; createdAt: string
  deal: { customer: { fullName: string; phone: string | null }; unit: { unitNumber: string; project: { name: string } } }
}
const FIELD = 'min-h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground'

export function MaintenanceClient() {
  const t = useTranslations('units.maintenance')
  const [status, setStatus] = useState<Status>('OPEN')
  const list = useQuery({
    queryKey: ['maintenance', status],
    queryFn: async () => (await api.get<Request[]>(`/api/v1/maintenance?status=${status}`)).data,
  })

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
      {list.data?.map((r) => <Card key={r.id} request={r} />)}
    </div>
  )
}

function Card({ request }: { request: Request }) {
  const t = useTranslations('units.maintenance')
  const { formatDate } = useFormatters()
  const qc = useQueryClient()
  const [status, setStatus] = useState(request.status)
  const [vendor, setVendor] = useState(request.vendor ?? '')
  const [reply, setReply] = useState(request.reply ?? '')
  const save = useMutation({
    mutationFn: () => api.patch(`/api/v1/maintenance/${request.id}`, { status, vendor, reply }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['maintenance'] }),
  })
  const { unit, customer } = request.deal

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
        <input className={FIELD} value={vendor} maxLength={200} aria-label={t('vendor')} placeholder={t('vendor')} onChange={(e) => setVendor(e.target.value)} />
      </div>
      <textarea className={`${FIELD} py-2`} rows={2} value={reply} maxLength={1000} aria-label={t('reply')} placeholder={t('reply')} onChange={(e) => setReply(e.target.value)} />
      {save.isError && <Alert tone="destructive">{t('failed')}</Alert>}
      <Button type="submit" loading={save.isPending}>{t('save')}</Button>
    </form>
  )
}
