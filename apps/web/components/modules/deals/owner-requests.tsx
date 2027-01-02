'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'

const STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const
const KINDS = ['RESALE', 'RENT'] as const
type Request = {
  id: string; dealId: string; kind: (typeof KINDS)[number]; asking: string | null; note: string | null
  status: (typeof STATUSES)[number]; reply: string | null; createdAt: string
  deal: { customer: { fullName: string; phone: string | null }; unit: { unitNumber: string; project: { name: string } } }
}
const FIELD = 'min-h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground'
const MONEY = '\\d{1,12}(\\.\\d{1,2})?'

/** With a deal: its history and a form to record one. Without: everything still open. */
export function OwnerRequests({ dealId, cancelled }: { dealId?: string; cancelled?: boolean }) {
  const t = useTranslations('deals.ownerRequests')
  const { can } = useCan()
  const qc = useQueryClient()
  const [kind, setKind] = useState<Request['kind']>('RESALE')
  const [asking, setAsking] = useState('')
  const [note, setNote] = useState('')
  const list = useQuery({
    queryKey: ['owner-requests', dealId ?? 'open'],
    queryFn: async () => (await api.get<Request[]>('/api/v1/owner-requests', { params: { dealId } })).data,
  })
  const add = useMutation({
    mutationFn: () => api.post(`/api/v1/owner-requests/deals/${dealId}`, { kind, asking: asking || undefined, note }),
    onSuccess: () => { setAsking(''); setNote(''); return qc.invalidateQueries({ queryKey: ['owner-requests'] }) },
  })
  const edit = can('deals', 'update')

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm text-foreground">
      <h3 className="font-semibold">{t('title')}</h3>
      {(list.isError || add.isError) && <Alert tone="destructive">{t('failed')}</Alert>}
      {list.data?.length === 0 && <p className="text-muted-foreground">{t('empty')}</p>}
      {list.data?.map((r) => <Row key={r.id} request={r} edit={edit} linked={!dealId} />)}
      {dealId && edit && !cancelled && (
        <form className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); add.mutate() }}>
          <select className={FIELD} value={kind} aria-label={t('kind')} onChange={(e) => setKind(e.target.value as Request['kind'])}>
            {KINDS.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
          </select>
          <input className={FIELD} inputMode="decimal" pattern={MONEY} value={asking} aria-label={t('asking')} placeholder={t('asking')} onChange={(e) => setAsking(e.target.value)} />
          <input className={`${FIELD} sm:col-span-2`} maxLength={1000} value={note} aria-label={t('note')} placeholder={t('note')} onChange={(e) => setNote(e.target.value)} />
          <div className="sm:col-span-2"><Button type="submit" variant="outline" loading={add.isPending}>{t('add')}</Button></div>
        </form>
      )}
    </section>
  )
}

function Row({ request, edit, linked }: { request: Request; edit: boolean; linked: boolean }) {
  const t = useTranslations('deals.ownerRequests')
  const { formatDate, formatNumber } = useFormatters()
  const qc = useQueryClient()
  const [status, setStatus] = useState(request.status)
  const [reply, setReply] = useState(request.reply ?? '')
  const save = useMutation({
    mutationFn: () => api.patch(`/api/v1/owner-requests/${request.id}`, { status, reply }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['owner-requests'] }),
  })
  const { unit, customer } = request.deal

  return (
    <form className="space-y-2 border-t border-border pt-2" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
      <p>
        {t(`kinds.${request.kind}`)}
        {request.asking && <> · <bdi className="tabular-nums">{formatNumber(Number(request.asking), { maximumFractionDigits: 2 })}</bdi></>}
        {' · '}{formatDate(request.createdAt)}
      </p>
      {linked && (
        <p className="text-muted-foreground">
          <Link href={`/deals/${request.dealId}`} className="text-primary"><bdi>{unit.unitNumber} · {unit.project.name}</bdi></Link> · <bdi>{customer.fullName}</bdi>
          {customer.phone && <> · <a href={`tel:${customer.phone}`} dir="ltr" className="text-primary">{customer.phone}</a></>}
        </p>
      )}
      {request.note && <p className="whitespace-pre-wrap" dir="auto">{request.note}</p>}
      {edit ? (
        <div className="grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
          <select className={FIELD} value={status} aria-label={t('status')} onChange={(e) => setStatus(e.target.value as Request['status'])}>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
          </select>
          <input className={FIELD} value={reply} maxLength={1000} aria-label={t('reply')} placeholder={t('reply')} onChange={(e) => setReply(e.target.value)} />
          <Button type="submit" variant="outline" loading={save.isPending}>{t('save')}</Button>
        </div>
      ) : <p className="text-muted-foreground">{t(`statuses.${request.status}`)}</p>}
      {save.isError && <Alert tone="destructive">{t('failed')}</Alert>}
    </form>
  )
}
