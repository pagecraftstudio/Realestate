'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { downloadDocx, useRemoveTemplate, useSaveTemplate, useTemplates, type TemplateKind, type Templates } from '@/lib/hooks/use-templates'

const ACTION = 'min-h-8 text-sm font-medium underline-offset-4 hover:underline'
const TAGS = {
  both: ['company_name', 'company_address', 'company_phone', 'today', 'client_name', 'client_id', 'client_phone', 'client_email', 'client_nationality', 'client_address', 'project', 'unit_number', 'unit_type', 'building', 'floor', 'area', 'built_up_area', 'price', 'currency'],
  contract: ['deal_number', 'sale_price', 'down_payment', '#installments', 'n', 'due_date', 'amount', '/installments'],
  reservation: ['reservation_date', 'expires_on', 'deposit', 'terms'],
}

export function TemplatesSection() {
  const t = useTranslations('settings.templates')
  const { data, isError } = useTemplates()

  return (
    <Card className="space-y-5 p-6">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground">{t('title')}</h3>
        <p className="text-xs text-muted-foreground">{t('hint')}</p>
      </div>
      {isError && <Alert tone="destructive">{t('failed')}</Alert>}
      {data && (['contract', 'reservation'] as const).map((kind) => <Row key={kind} kind={kind} saved={data[kind]} />)}
      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer py-1 font-medium text-foreground">{t('tags')}</summary>
        {(['both', 'contract', 'reservation'] as const).map((group) => (
          <div key={group} className="mt-2">
            <p className="font-medium">{t(group)}</p>
            <p dir="ltr" className="text-start font-mono leading-6">{TAGS[group].map((tag) => `{${tag}}`).join('  ')}</p>
          </div>
        ))}
      </details>
    </Card>
  )
}

function Row({ kind, saved }: { kind: TemplateKind; saved: Templates[TemplateKind] }) {
  const t = useTranslations('settings.templates')
  const save = useSaveTemplate(kind)
  const remove = useRemoveTemplate(kind)
  const [problem, setProblem] = useState('')
  const failed = (error: unknown) =>
    setProblem((error as { response?: { data?: { message?: string } } }).response?.data?.message ?? t('failed'))

  return (
    <div className="space-y-2 border-t border-border pt-4">
      <p className="text-sm font-medium text-foreground">{t(`${kind}Name`)}</p>
      <p className="break-all text-xs text-muted-foreground">{saved ? saved.name : t(`${kind}Default`)}</p>
      {problem && <Alert tone="destructive">{problem}</Alert>}
      <div className="flex flex-wrap gap-4">
        {(saved || kind === 'contract') && (
          <button type="button" className={`${ACTION} text-primary`} onClick={async () => setProblem(await downloadDocx(`/api/v1/templates/${kind}/file`, `${kind}-template.docx`))}>{t('download')}</button>
        )}
        {saved && (
          <button type="button" className={`${ACTION} text-destructive`} disabled={remove.isPending} onClick={() => { setProblem(''); remove.mutate(undefined, { onError: failed }) }}>{t('remove')}</button>
        )}
      </div>
      <label className="block space-y-1 text-xs text-muted-foreground">
        <span>{save.isPending ? t('uploading') : t('upload')}</span>
        <input
          type="file"
          accept=".docx"
          disabled={save.isPending}
          className="block w-full text-sm text-foreground file:me-3 file:min-h-9 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:text-sm file:text-foreground"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            setProblem('')
            save.mutate(file, { onError: failed })
          }}
        />
      </label>
    </div>
  )
}
