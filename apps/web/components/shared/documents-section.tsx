'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { FileText } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { useCan } from '@/lib/hooks/use-can'
import { openDocument, useDeleteDocument, useDocuments, useUploadDocument, type RelatedType } from '@/lib/hooks/use-documents'
import { useFormatters } from '@/lib/hooks/use-formatters'

const MAX_BYTES = 4 * 1024 * 1024
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx'
const ACTION = 'min-h-8 text-xs font-medium underline-offset-4 hover:underline'

export function DocumentsSection({ type, id }: { type: RelatedType; id: string }) {
  const t = useTranslations('documents')
  const { formatDate } = useFormatters()
  const { can } = useCan()
  const mayRead = can('documents', 'read')
  const list = useDocuments(type, id, mayRead)
  const upload = useUploadDocument(type, id)
  const remove = useDeleteDocument()
  const [problem, setProblem] = useState('')
  const [confirming, setConfirming] = useState('')

  if (!mayRead) return null
  const failed = (error: unknown) =>
    setProblem((error as { response?: { data?: { error?: string } } }).response?.data?.error ?? t('failed'))

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <FileText className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        {t('title')}
      </h3>
      {type === 'DEAL' && <p className="text-xs text-muted-foreground">{t('buyerSees')}</p>}
      {problem && <Alert tone="destructive">{problem}</Alert>}
      {list.isError && <Alert tone="destructive">{t('loadFailed')}</Alert>}
      {list.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('empty')}</p>}
      {list.data?.map((d) => (
        <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-sm">
          <div className="min-w-0">
            <p className="break-all font-medium text-foreground" dir="auto">{d.name}</p>
            <p className="text-xs text-muted-foreground">{formatDate(d.createdAt)}</p>
          </div>
          <div className="flex gap-4">
            <button type="button" className={`${ACTION} text-primary`} onClick={() => { setProblem(''); openDocument(d.id).catch(failed) }}>{t('open')}</button>
            {can('documents', 'delete') && (
              <button
                type="button"
                className={`${ACTION} text-destructive`}
                disabled={remove.isPending}
                onClick={() => {
                  if (confirming !== d.id) return setConfirming(d.id)
                  setProblem('')
                  remove.mutate(d.id, { onError: failed })
                }}
              >
                {confirming === d.id ? t('confirmDelete') : t('delete')}
              </button>
            )}
          </div>
        </div>
      ))}
      {can('documents', 'create') && (
        <label className="block space-y-1 text-xs text-muted-foreground">
          <span>{upload.isPending ? t('uploading') : t('add')}</span>
          <input
            type="file"
            accept={ACCEPT}
            disabled={upload.isPending}
            className="block w-full text-sm text-foreground file:me-3 file:min-h-9 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:text-sm file:text-foreground"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              if (file.size > MAX_BYTES) return setProblem(t('tooLarge'))
              setProblem('')
              upload.mutate(file, { onError: failed })
            }}
          />
        </label>
      )}
    </section>
  )
}
