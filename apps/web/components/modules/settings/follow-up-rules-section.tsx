'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrgSettings, useUpdateOrgSettings, type FollowUpRule } from '@/lib/hooks/use-settings'

const KINDS = ['late', 'due', 'viewings', 'leads'] as const
const FIELD = 'w-full rounded-md border border-input bg-surface px-3 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60'

/** The company's own follow-up lists, shown as extra tabs on the Communication page. */
export function FollowUpRulesSection({ canManage }: { canManage: boolean }) {
  const t = useTranslations('settings.followUpRules')
  const { data: org, isLoading, isError, refetch } = useOrgSettings()
  const update = useUpdateOrgSettings()
  const [rules, setRules] = useState<FollowUpRule[]>([])

  useEffect(() => { setRules(org?.settings?.followUpRules ?? []) }, [org])

  if (isLoading) return <Skeleton className="h-40 w-full" />
  if (isError) return <LoadErrorBanner onRetry={() => void refetch()} />

  const change = (id: string, patch: Partial<FollowUpRule>) => {
    update.reset()
    setRules((now) => now.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  return (
    <Card className="space-y-4 p-6">
      <div>
        <h2 className="text-sm font-semibold text-foreground">{t('title')}</h2>
        <p className="text-xs text-muted-foreground">{t('hint')}</p>
      </div>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); update.mutate({ settings: { followUpRules: rules } }) }}>
        {rules.map((rule) => (
          <fieldset key={rule.id} disabled={!canManage} className="space-y-3 rounded-md border border-border p-4">
            <legend className="sr-only">{rule.name || t('name')}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-medium text-foreground">
                <span className="block">{t('name')}</span>
                <input required maxLength={40} dir="auto" value={rule.name} className={`${FIELD} h-9`} onChange={(e) => change(rule.id, { name: e.target.value })} />
              </label>
              <label className="space-y-1 text-sm font-medium text-foreground">
                <span className="block">{t('kind')}</span>
                <select value={rule.kind} className={`${FIELD} h-9`} onChange={(e) => change(rule.id, { kind: e.target.value as FollowUpRule['kind'], minAmount: null })}>
                  {KINDS.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-sm font-medium text-foreground">
                <span className="block">{t(`days.${rule.kind}`)}</span>
                <input type="number" required min={rule.kind === 'late' || rule.kind === 'leads' ? 1 : 0} max={365} step={1} inputMode="numeric" value={Number.isNaN(rule.days) ? '' : rule.days} className={`${FIELD} h-9`} onChange={(e) => change(rule.id, { days: e.target.valueAsNumber })} />
              </label>
              {(rule.kind === 'late' || rule.kind === 'due') && (
                <label className="space-y-1 text-sm font-medium text-foreground">
                  <span className="block">{t('minAmount')}</span>
                  <input type="number" min={1} step="any" inputMode="decimal" value={rule.minAmount ?? ''} className={`${FIELD} h-9`} onChange={(e) => change(rule.id, { minAmount: e.target.value === '' ? null : Number(e.target.value) })} />
                </label>
              )}
            </div>
            <label className="block space-y-1 text-sm font-medium text-foreground">
              <span className="block">{t('message')}</span>
              <textarea required rows={3} maxLength={600} dir="auto" value={rule.message} className={`${FIELD} py-2`} onChange={(e) => change(rule.id, { message: e.target.value })} />
              <span className="block text-xs font-normal text-muted-foreground">{t(`words.${rule.kind}`)}</span>
            </label>
            {canManage && <Button type="button" variant="ghost" onClick={() => { update.reset(); setRules(rules.filter((r) => r.id !== rule.id)) }}>{t('remove')}</Button>}
          </fieldset>
        ))}
        {rules.length === 0 && <p className="text-sm text-muted-foreground">{t('none')}</p>}
        {update.isError && <Alert tone="destructive">{t('saveFailed')}</Alert>}
        {update.isSuccess && <Alert tone="success">{t('saved')}</Alert>}
        {canManage && (
          <div className="flex flex-wrap gap-3">
            {rules.length < 10 && (
              <Button type="button" variant="outline" onClick={() => { update.reset(); setRules([...rules, { id: `rule-${Date.now().toString(36)}`, name: '', kind: 'late', days: 30, minAmount: null, message: '' }]) }}>{t('add')}</Button>
            )}
            <Button type="submit" loading={update.isPending}>{t('save')}</Button>
          </div>
        )}
      </form>
    </Card>
  )
}
