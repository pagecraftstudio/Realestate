'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { api } from '@/lib/api'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { useLogCommunication } from '@/lib/hooks/use-comms'
import { waLink } from '@/lib/whatsapp'
import { useAuthStore } from '@/stores/auth.store'

type Who = { customerId?: string; leadId?: string; name: string; phone: string | null; sentToday: boolean }
type Owed = Who & { amount: number; count: number; dueDate: string }
type FollowUpData = { late: Owed[]; due: Owed[]; viewings: (Who & { key: string; at: string })[]; leads: (Who & { since: string })[] }
const TABS = ['late', 'due', 'viewings', 'leads'] as const

/** Who to message today. Nothing is sent here: WhatsApp opens with the text, and the person sends it. */
export function FollowUps() {
  const t = useTranslations('communication.followUps')
  const { formatAmount, formatDate, formatDateTime, formatNumber } = useFormatters()
  const { can } = useCan()
  const company = useAuthStore((s) => s.user?.organization?.name) ?? ''
  const qc = useQueryClient()
  const log = useLogCommunication()
  const [tab, setTab] = useState<(typeof TABS)[number]>('late')
  const [open, setOpen] = useState('')
  const [text, setText] = useState('')
  const { data, isError, refetch } = useQuery({
    queryKey: ['follow-ups'],
    queryFn: async () => (await api.get<FollowUpData>('/api/v1/communications/follow-ups')).data,
  })

  const locale = useLocale().startsWith('ar') ? 'ar' : 'en'
  const [question, setQuestion] = useState('')
  const ai = useQuery({
    queryKey: ['ai-enabled'],
    queryFn: async () => (await api.get<{ enabled: boolean }>('/api/v1/communications/ai')).data.enabled,
  })
  const answer = useMutation({
    mutationFn: async () => (await api.post<{ text: string }>('/api/v1/communications/ai/ask', { question, locale })).data.text,
  })
  const draft = useMutation({
    mutationFn: async (id: string) =>
      ({ id, text: (await api.post<{ text: string }>('/api/v1/communications/ai/draft', { kind: tab, id, locale })).data.text }),
  })

  if (isError) return <LoadErrorBanner onRetry={() => void refetch()} />
  if (!data) return <div className="h-24 animate-pulse rounded-lg border border-border bg-muted" />

  const owedRow = (key: 'late' | 'due') => data[key].map((x) => {
    const values = { name: x.name, company, amount: formatAmount(x.amount), date: formatDate(x.dueDate) }
    return { ...x, id: x.customerId!, detail: t(`${key}Detail`, { ...values, count: formatNumber(x.count) }), message: t(`${key}Message`, values) }
  })
  const rows = tab === 'late' || tab === 'due' ? owedRow(tab)
    : tab === 'viewings' ? data.viewings.map((x) => ({
        ...x, id: x.key, detail: formatDateTime(x.at), message: t('viewingsMessage', { name: x.name, company, date: formatDateTime(x.at) }),
      }))
    : data.leads.map((x) => ({
        ...x, id: x.leadId!, detail: t('leadsDetail', { date: formatDate(x.since) }), message: t('leadsMessage', { name: x.name, company }),
      }))

  function record(row: Who, content: string) {
    if (!can('communications', 'create')) return
    log.mutate(
      { customerId: row.customerId, leadId: row.leadId, channel: 'WHATSAPP', direction: 'OUTBOUND', content },
      { onSuccess: () => void qc.invalidateQueries({ queryKey: ['follow-ups'] }) },
    )
    setOpen('')
  }

  return (
    <section className="mb-6 space-y-3 rounded-lg border border-border bg-card p-4" aria-label={t('title')}>
      <h2 className="text-sm font-semibold text-foreground">{t('title')}</h2>
      {ai.data && (
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (question.trim().length > 1) answer.mutate() }}>
          <div className="flex gap-2">
            <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={500} aria-label={t('ask')} placeholder={t('askPlaceholder')} className="min-h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <button type="submit" disabled={answer.isPending || question.trim().length < 2} className="min-h-9 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-50">{answer.isPending ? t('thinking') : t('ask')}</button>
          </div>
          <p className="text-xs text-muted-foreground">{t('aiNote')}</p>
          {answer.isError && <p role="alert" className="text-sm text-destructive">{t('aiFailed')}</p>}
          {answer.data && <p role="status" dir="auto" className="whitespace-pre-wrap rounded-md border border-border p-3 text-sm text-foreground">{answer.data}</p>}
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {TABS.map((key) => (
          <button
            key={key} type="button" aria-pressed={tab === key} onClick={() => { setTab(key); setOpen('') }}
            className={`min-h-9 rounded-md border px-3 text-sm ${tab === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-foreground hover:bg-muted'}`}
          >
            {t(key)} <span className="tabular-nums">({formatNumber(data[key].length)})</span>
          </button>
        ))}
      </div>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">{t('empty')}</p>}
      <ul className="divide-y divide-border">
        {rows.map((row) => (
          <li key={row.id} className="space-y-2 py-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium text-foreground">{row.name}</p>
                <p className="text-xs tabular-nums text-muted-foreground">{row.detail}{row.sentToday && ` · ${t('sentToday')}`}</p>
              </div>
              {row.phone
                ? <button type="button" className="min-h-9 text-sm font-medium text-primary underline-offset-4 hover:underline" aria-expanded={open === row.id} onClick={() => { setOpen(open === row.id ? '' : row.id); setText(row.message) }}>{t('write')}</button>
                : <span className="text-xs text-muted-foreground">{t('noPhone')}</span>}
            </div>
            {open === row.id && row.phone && (
              <div className="space-y-2">
                <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label={t('message')} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                {ai.data && can('communications', 'create') && (
                  <button type="button" disabled={draft.isPending} onClick={() => draft.mutate(row.id, { onSuccess: (d) => setOpen((now) => { if (now === d.id) setText(d.text); return now }) })} className="me-3 min-h-9 rounded-md border border-border px-3 text-sm text-foreground hover:bg-muted disabled:opacity-50">{draft.isPending ? t('thinking') : t('aiDraft')}</button>
                )}
                {draft.isError && draft.variables === row.id && <p role="alert" className="text-destructive">{t('aiFailed')}</p>}
                <a className="inline-flex min-h-9 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground" href={waLink(row.phone, text)} target="_blank" rel="noreferrer" onClick={() => record(row, text)}>{t('openWhatsapp')}</a>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
