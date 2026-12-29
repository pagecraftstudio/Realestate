'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { PageHeader } from '@/components/shared/page-header'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { usePermissions, useSetRolePermissions } from '@/lib/hooks/use-permissions'

export function PermissionsClient() {
  const t = useTranslations('permissions')
  const tRoles = useTranslations('team.roles')
  const { data, isLoading, isError, refetch } = usePermissions()
  const save = useSetRolePermissions()
  const [role, setRole] = useState('SALES_MANAGER')
  const [draft, setDraft] = useState<string[] | null>(null)

  const current = data?.roles.find((r) => r.role === role)
  const ticked = draft ?? current?.rights ?? []
  const changed = !!draft && !!current && [...draft].sort().join() !== [...current.rights].sort().join()

  // "leads.read" -> one row per module, one tick box per action.
  const modules = new Map<string, string[]>()
  for (const id of data?.rights ?? []) {
    const name = id.split('.')[0]!
    modules.set(name, [...(modules.get(name) ?? []), id])
  }

  const send = (rights: string[] | null) =>
    save.mutate({ role, rights }, { onSuccess: () => setDraft(null) })

  return (
    <div className="space-y-4">
      <PageHeader title={t('title')} description={t('subtitle')} />

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : isError || !data || !current ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-foreground">
              {t('role')}
              <select
                value={role}
                className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onChange={(e) => { setRole(e.target.value); setDraft(null); save.reset() }}
              >
                {data.roles.map((r) => <option key={r.role} value={r.role}>{tRoles(r.role)}</option>)}
              </select>
            </label>
            <Badge>{current.custom ? t('custom') : t('default')}</Badge>
          </div>

          {!current.editable && <Alert tone="warning">{t('ownRole')}</Alert>}
          {current.editable && data.grantable.length < data.rights.length && <Alert tone="info">{t('notYours')}</Alert>}
          {save.isError && <Alert tone="destructive">{t('saveFailed')}</Alert>}
          {save.isSuccess && !changed && <Alert tone="success">{t('saved')}</Alert>}

          <Card className="divide-y divide-border p-0">
            {[...modules].map(([name, ids]) => (
              <fieldset key={name} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
                <legend className="float-start w-full text-sm font-medium text-foreground sm:w-64">{t(`modules.${name}`)}</legend>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {ids.map((id) => (
                    <label key={id} className="flex min-h-8 cursor-pointer items-center gap-2 text-sm text-foreground">
                      <Checkbox
                        checked={ticked.includes(id)}
                        aria-label={`${t(`modules.${name}`)}: ${t(`actions.${id.split('.')[1]}`)}`}
                        // A right you do not hold can be taken away, but not handed out.
                        disabled={!current.editable || (!data.grantable.includes(id) && !current.rights.includes(id))}
                        onChange={(e) => {
                          save.reset()
                          setDraft(e.target.checked ? [...ticked, id] : ticked.filter((x) => x !== id))
                        }}
                      />
                      {t(`actions.${id.split('.')[1]}`)}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </Card>

          {current.editable && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={!changed || save.isPending} onClick={() => send(ticked)}>{t('save')}</Button>
              <Button type="button" variant="outline" disabled={!current.custom || save.isPending} onClick={() => send(null)}>{t('reset')}</Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
