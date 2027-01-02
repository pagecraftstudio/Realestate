'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'

type Row = { participation: string; trusted: boolean; suspended: boolean; domain: string | null; organization: { id: string; name: string } }
const URL = '/api/v1/marketplace/platform/companies'

export function LiveCompanies() {
  const t = useTranslations('superadmin.live')
  const qc = useQueryClient()
  const [confirming, setConfirming] = useState('')
  const list = useQuery({ queryKey: ['platform-companies'], queryFn: async () => (await api.get<Row[]>(URL)).data })
  const save = useMutation({
    mutationFn: ({ id, ...body }: { id: string; trusted?: boolean; suspended?: boolean; domain?: string | null }) => api.patch(`${URL}/${id}`, body),
    onSettled: () => qc.invalidateQueries({ queryKey: ['platform-companies'] }),
  })
  // Both change what the public sees, so each needs a second tap.
  const twice = (key: string, run: () => void) => () => {
    if (confirming !== key) return setConfirming(key)
    setConfirming('')
    run()
  }

  return (
    <div className="space-y-4 p-4">
      <h1 className="typo-section-title">{t('companiesTitle')}</h1>
      {(save.isError || list.isError) && <Alert tone="destructive">{t('failed')}</Alert>}
      {list.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('empty')}</p>}
      {list.data?.map((c) => (
        <div key={c.organization.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-4 text-sm text-foreground">
          <p>
            <bdi className="font-semibold">{c.organization.name}</bdi> · {t(`participation.${c.participation}`)}
            {c.trusted && ` · ${t('trusted')}`}{c.suspended && ` · ${t('suspended')}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <form className="flex gap-2" onSubmit={(e) => {
              e.preventDefault()
              const value = String(new FormData(e.currentTarget).get('domain')).trim()
              save.mutate({ id: c.organization.id, domain: value || null })
            }}>
              <Input name="domain" dir="ltr" defaultValue={c.domain ?? ''} placeholder="homes.example.com" aria-label={t('domain')} />
              <Button type="submit" variant="outline" disabled={save.isPending}>{t('saveDomain')}</Button>
            </form>
            <Button type="button" variant="outline" disabled={save.isPending} onClick={twice(`t${c.organization.id}`, () => save.mutate({ id: c.organization.id, trusted: !c.trusted }))}>
              {confirming === `t${c.organization.id}` ? t('confirm') : c.trusted ? t('removeTrust') : t('trust')}
            </Button>
            <Button type="button" variant="outline" disabled={save.isPending} onClick={twice(`s${c.organization.id}`, () => save.mutate({ id: c.organization.id, suspended: !c.suspended }))}>
              {confirming === `s${c.organization.id}` ? t('confirm') : c.suspended ? t('restore') : t('suspend')}
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
