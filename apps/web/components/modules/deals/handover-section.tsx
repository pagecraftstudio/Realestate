'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { api } from '@/lib/api'
import { useCan } from '@/lib/hooks/use-can'
import { openDocument } from '@/lib/hooks/use-documents'
import { useFormatters } from '@/lib/hooks/use-formatters'

type Handover = {
  items: string[]
  checked: string[]
  handedOverAt: string | null
  receivedBy: string | null
  keysCount: number | null
  defects: { id: string; description: string; documentId: string | null; fixedAt: string | null }[]
}

const FIELD = 'min-h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground'
const BUTTON = 'min-h-9 rounded-md border border-input px-3 text-sm text-foreground hover:bg-muted disabled:opacity-50'

export function HandoverSection({ dealId }: { dealId: string }) {
  const t = useTranslations('deals.handover')
  const { formatDate } = useFormatters()
  const { can } = useCan()
  const qc = useQueryClient()
  const url = `/api/v1/handover/${dealId}`
  const [description, setDescription] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [receivedBy, setReceivedBy] = useState('')
  const [keys, setKeys] = useState('')
  const [accept, setAccept] = useState(false)

  const { data, isError } = useQuery({ queryKey: ['handover', dealId], queryFn: async () => (await api.get<Handover>(url)).data })
  const run = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSettled: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['handover', dealId] }),
      qc.invalidateQueries({ queryKey: ['documents', 'DEAL', dealId] }),
    ]),
  })

  if (isError) return <Alert tone="destructive">{t('loadFailed')}</Alert>
  if (!data) return null
  const edit = can('deals', 'update')
  const done = !!data.handedOverAt
  const open = data.defects.filter((d) => !d.fixedAt).length

  async function addDefect() {
    let documentId: string | undefined
    if (photo) {
      const body = new FormData()
      body.append('relatedType', 'DEAL')
      body.append('relatedId', dealId)
      body.append('name', `${t('photo')}: ${description}`.slice(0, 255))
      body.append('file', photo) // last, so the server has read the fields when the file arrives
      documentId = (await api.post<{ id: string }>('/api/v1/documents/upload', body, { headers: { 'Content-Type': 'multipart/form-data' } })).data.id
    }
    await api.post(`${url}/defects`, { description, documentId })
    setDescription('')
    setPhoto(null)
  }

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm">
      <h3 className="flex items-center gap-2 font-semibold text-foreground">
        <KeyRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        {t('title')}
      </h3>
      {run.isError && <Alert tone="destructive">{t('failed')}</Alert>}

      <div className="grid gap-2 sm:grid-cols-2">
        {data.items.map((item) => (
          <label key={item} className="flex min-h-9 items-center gap-2 text-foreground">
            <input
              type="checkbox"
              checked={data.checked.includes(item)}
              disabled={!edit || done || run.isPending}
              onChange={(e) => {
                // Read now: the box is controlled, so it has reset by the time the request runs.
                const checked = e.target.checked ? [...data.checked, item] : data.checked.filter((x) => x !== item)
                run.mutate(() => api.put(`${url}/checklist`, { checked }))
              }}
            />
            {t(`items.${item}`)}
          </label>
        ))}
      </div>

      <h4 className="font-medium text-foreground">{t('defects')}</h4>
      {!data.defects.length && <p className="text-muted-foreground">{t('noDefects')}</p>}
      {data.defects.map((d) => (
        <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
          <p className={d.fixedAt ? 'text-muted-foreground line-through' : 'text-foreground'} dir="auto">{d.description}</p>
          <div className="flex gap-2">
            {d.documentId && can('documents', 'read') && (
              <button type="button" className={BUTTON} onClick={() => run.mutate(() => openDocument(d.documentId!))}>{t('photo')}</button>
            )}
            {edit && (
              <button type="button" className={BUTTON} disabled={run.isPending} onClick={() => run.mutate(() => api.patch(`${url}/defects/${d.id}`, { fixed: !d.fixedAt }))}>
                {d.fixedAt ? t('reopen') : t('markFixed')}
              </button>
            )}
          </div>
        </div>
      ))}

      {edit && (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run.mutate(addDefect) }}>
          <input className={`${FIELD} min-w-0 flex-1`} value={description} onChange={(e) => setDescription(e.target.value)} required minLength={3} maxLength={500} aria-label={t('describe')} placeholder={t('describe')} />
          {can('documents', 'create') && (
            <input key={photo ? 'chosen' : 'empty'} type="file" accept=".jpg,.jpeg,.png,.webp" aria-label={t('photo')} className="max-w-full text-foreground" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          )}
          <button type="submit" className={BUTTON} disabled={run.isPending}>{t('addDefect')}</button>
          <p className="w-full text-xs text-muted-foreground">{t('buyerSees')}</p>
        </form>
      )}

      {done ? (
        <p role="status" className="rounded-md border border-border p-3 text-foreground">
          {t('done', { date: formatDate(data.handedOverAt!), name: data.receivedBy ?? '', keys: data.keysCount ?? 0 })}
        </p>
      ) : edit && (
        <form
          className="flex flex-wrap items-center gap-2 border-t border-border pt-3"
          onSubmit={(e) => { e.preventDefault(); run.mutate(() => api.post(`${url}/complete`, { receivedBy, keysCount: Number(keys), acceptOpenDefects: accept })) }}
        >
          <input className={FIELD} value={receivedBy} onChange={(e) => setReceivedBy(e.target.value)} required minLength={2} aria-label={t('receivedBy')} placeholder={t('receivedBy')} />
          <input className={`${FIELD} w-28`} type="number" min={1} max={50} value={keys} onChange={(e) => setKeys(e.target.value)} required aria-label={t('keys')} placeholder={t('keys')} />
          {open > 0 && (
            <label className="flex items-center gap-2 text-foreground">
              <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
              {t('accept', { count: open })}
            </label>
          )}
          <button type="submit" className={BUTTON} disabled={run.isPending || data.checked.length < data.items.length || (open > 0 && !accept)}>{t('handOver')}</button>
        </form>
      )}
    </section>
  )
}
