'use client'

import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { Download } from 'lucide-react'
import { PageContainer, PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { api } from '@/lib/api'
import { toast } from '@/stores/toast.store'

type Issue = { sheet: 'projects' | 'units' | 'clients' | 'deals' | 'installments'; row: number; code: string; value?: string }
type Report = {
  imported: boolean
  errors: Issue[]
  skipped: Issue[]
  summary: Record<(typeof COUNTS)[number] | (typeof TOTALS)[number], number | string>
}

type Past = { id: string; createdAt: string; counts: Record<(typeof COUNTS)[number], number> }

const SHOWN = 100
const MAX_BYTES = 2 * 1024 * 1024
const COUNTS = ['projects', 'buildings', 'units', 'clients', 'deals', 'installments'] as const
const TOTALS = ['totalValue', 'dealsValue', 'paidValue'] as const

export default function ImportClient() {
  const t = useTranslations('importData')
  const locale = useLocale()
  const queryClient = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)

  const failed = (error: unknown) => {
    const response = (error as { response?: { status?: number; data?: { error?: string } } }).response
    const code = response?.status === 403 ? 'forbidden' : response?.data?.error
    toast({ type: 'error', title: code && t.has(`failures.${code}`) ? t(`failures.${code}`) : t('failures.generic') })
  }

  const upload = useMutation({
    mutationFn: async (commit: boolean) => {
      const form = new FormData()
      form.append('file', file!)
      const res = await api.post<Report>(`/api/v1/import${commit ? '?commit=true' : ''}`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return res.data
    },
    onSuccess: (report) => {
      if (!report.imported) return
      toast({ type: 'success', title: t('done') })
      void queryClient.invalidateQueries()
    },
    onError: failed,
  })

  const [undoing, setUndoing] = useState<string | null>(null)
  const history = useQuery({
    queryKey: ['import-history'],
    queryFn: async () => (await api.get<Past[]>('/api/v1/import/history')).data,
  })
  const undo = useMutation({
    mutationFn: (id: string) => api.post(`/api/v1/import/${id}/undo`),
    onSuccess: () => {
      toast({ type: 'success', title: t('undone') })
      upload.reset()
      void queryClient.invalidateQueries()
    },
    onError: failed,
    onSettled: () => setUndoing(null),
  })

  async function downloadTemplate() {
    try {
      const res = await api.get<Blob>(`/api/v1/import/template?lang=${locale}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `ablaj-import-${locale}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      failed(error)
    }
  }

  function choose(next: File | null) {
    upload.reset()
    if (next && next.size > MAX_BYTES) {
      toast({ type: 'error', title: t('failures.tooLarge') })
      next = null
      if (input.current) input.current.value = ''
    }
    setFile(next)
  }

  const report = upload.data
  const nothingNew = report && COUNTS.every((k) => report.summary[k] === 0)

  const issues = (list: Issue[]) => (
    <ul className="max-h-72 space-y-1 overflow-y-auto text-sm">
      {list.slice(0, SHOWN).map((i, index) => (
        <li key={index}>
          <span className="font-medium">{t('where', { sheet: t(`sheets.${i.sheet}`), row: i.row })}</span>{' '}
          {t(`codes.${i.code}`)}
          {i.value ? <bdi className="text-muted-foreground"> ({i.value})</bdi> : null}
        </li>
      ))}
      {list.length > SHOWN && <li className="text-muted-foreground">{t('more', { count: list.length - SHOWN })}</li>}
    </ul>
  )

  return (
    <PageContainer>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button variant="secondary" onClick={downloadTemplate}>
            <Download className="h-4 w-4" aria-hidden="true" />
            {t('template')}
          </Button>
        }
      />
      <div className="space-y-4">
        <Card className="space-y-4 p-4 sm:p-6">
          <p className="typo-body-secondary">{t('howTo')}</p>
          <label className="block space-y-2 text-sm font-medium">
            {t('choose')}
            <input
              ref={input}
              type="file"
              accept=".xlsx"
              disabled={upload.isPending}
              onChange={(e) => choose(e.target.files?.[0] ?? null)}
              className="block w-full text-sm font-normal file:me-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-2"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => upload.mutate(false)} disabled={!file || report?.imported} loading={upload.isPending}>
              {t('check')}
            </Button>
            {report && !report.imported && !report.errors.length && !nothingNew && (
              <Button onClick={() => upload.mutate(true)} loading={upload.isPending}>
                {t('import')}
              </Button>
            )}
          </div>
        </Card>

        {report && (
          <>
            {report.errors.length > 0 ? (
              <Alert tone="destructive" title={t('hasErrors', { count: report.errors.length })}>
                {t('nothingSaved')}
              </Alert>
            ) : (
              <Alert tone="success" title={report.imported ? t('done') : nothingNew ? t('nothingNew') : t('ready')} />
            )}
            {report.errors.length === 0 && (
              <Card className="p-4 sm:p-6">
                <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {COUNTS.map((k) => (
                    <div key={k}>
                      <dt className="text-sm text-muted-foreground">{t(`counts.${k}`)}</dt>
                      <dd className="text-xl font-semibold">{report.summary[k].toLocaleString(locale)}</dd>
                    </div>
                  ))}
                  {TOTALS.map((k) => (
                    <div key={k}>
                      <dt className="text-sm text-muted-foreground">{t(k)}</dt>
                      <dd className="text-xl font-semibold">{Number(report.summary[k]).toLocaleString(locale)}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            )}
            {report.errors.length > 0 && <Card className="p-4 sm:p-6">{issues(report.errors)}</Card>}
            {report.skipped.length > 0 && (
              <Card className="space-y-2 p-4 sm:p-6">
                <h2 className="text-sm font-semibold">{t('skipped', { count: report.skipped.length })}</h2>
                {issues(report.skipped)}
              </Card>
            )}
          </>
        )}

        {history.data && history.data.length > 0 && (
          <Card className="space-y-2 p-4 sm:p-6">
            <h2 className="text-sm font-semibold">{t('history')}</h2>
            <ul className="divide-y divide-border">
              {history.data.map((past) => (
                <li key={past.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-medium">
                      {new Date(past.createdAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                    <p className="text-muted-foreground">
                      {COUNTS.filter((k) => past.counts[k]).map((k) => `${t(`counts.${k}`)}: ${past.counts[k].toLocaleString(locale)}`).join(' · ')}
                    </p>
                  </div>
                  <Button variant="secondary" onClick={() => setUndoing(past.id)} disabled={undo.isPending}>
                    {t('undo')}
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
      <ConfirmDialog
        open={undoing !== null}
        onCancel={() => setUndoing(null)}
        title={t('undoTitle')}
        description={t('undoBody')}
        confirmLabel={t('undo')}
        danger
        loading={undo.isPending}
        onConfirm={() => undo.mutate(undoing!)}
      />
    </PageContainer>
  )
}
