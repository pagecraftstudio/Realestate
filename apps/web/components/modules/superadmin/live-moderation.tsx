'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { formatMoney } from '@/lib/currency'

type Row = {
  id: string; status: string; feedback: string | null
  snapshot: { projectName: string; city: string | null; unitType: string; price: number; currency: string; area: number; bedrooms: number; bathrooms: number; images: string[] }
  organization: { name: string }
}
const STATUSES = ['PENDING_REVIEW', 'PUBLISHED', 'SUSPENDED', 'REJECTED', 'RESUBMISSION_REQUIRED'] as const
const ACTIONS: Record<string, readonly string[]> = {
  PENDING_REVIEW: ['APPROVE', 'CHANGES', 'REJECT', 'SUSPEND'],
  PUBLISHED: ['CHANGES', 'REJECT', 'SUSPEND'],
  SUSPENDED: ['APPROVE'],
}
const URL = '/api/v1/marketplace/platform/listings'

export function LiveModeration() {
  const t = useTranslations('superadmin.live')
  const qc = useQueryClient()
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('PENDING_REVIEW')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const list = useQuery({ queryKey: ['platform-listings', status], queryFn: async () => (await api.get<Row[]>(`${URL}?status=${status}`)).data })
  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: string }) => api.post(`${URL}/${id}`, { decision, notes: notes[id] ?? '' }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['platform-listings'] }),
  })
  const problem = (decide.error as { response?: { data?: { error?: string } } } | null)?.response?.data?.error

  return (
    <div className="space-y-4 p-4">
      <h1 className="typo-section-title">{t('reviewTitle')}</h1>
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Button key={s} type="button" variant={s === status ? 'primary' : 'outline'} aria-pressed={s === status} onClick={() => setStatus(s)}>{t(`statuses.${s}`)}</Button>
        ))}
      </div>
      {(decide.isError || list.isError) && <Alert tone="destructive">{problem ?? t('failed')}</Alert>}
      {list.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('empty')}</p>}
      {list.data?.map((r) => (
        <article key={r.id} className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm text-foreground">
          <p className="font-semibold"><bdi>{r.organization.name}</bdi> · <bdi>{r.snapshot.projectName}</bdi></p>
          <p className="text-muted-foreground">
            {r.snapshot.unitType} · {r.snapshot.city} · {formatMoney(r.snapshot.price, r.snapshot.currency)} · {r.snapshot.area} m² · {t('rooms', { beds: r.snapshot.bedrooms, baths: r.snapshot.bathrooms })}
          </p>
          {r.snapshot.images.length > 0 && (
            <div className="flex gap-2 overflow-x-auto">
              {r.snapshot.images.map((src) => <img key={src} src={src} alt="" className="h-28 w-40 shrink-0 rounded-md object-cover" referrerPolicy="no-referrer" />)}
            </div>
          )}
          {r.feedback && <p dir="auto">{r.feedback}</p>}
          {ACTIONS[r.status] && (
            <>
              <textarea rows={2} maxLength={1000} value={notes[r.id] ?? ''} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} aria-label={t('reason')} placeholder={t('reason')} className="w-full rounded-md border border-input bg-background px-3 py-2" />
              <div className="flex flex-wrap gap-2">
                {ACTIONS[r.status]!.map((a) => (
                  <Button key={a} type="button" variant={a === 'APPROVE' ? 'primary' : 'outline'} disabled={decide.isPending || (a !== 'APPROVE' && !notes[r.id]?.trim())} onClick={() => decide.mutate({ id: r.id, decision: a })}>{t(`actions.${a}`)}</Button>
                ))}
              </div>
            </>
          )}
        </article>
      ))}
    </div>
  )
}
