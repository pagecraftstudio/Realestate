'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useCan } from '@/lib/hooks/use-can'
import { useChargeTypes, type ChargeType } from '@/lib/hooks/use-charge-types'

const FIELD = 'min-h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground'
const EMPTY = { name: '', method: 'FIXED' as ChargeType['method'], value: '', frequency: 'ONCE' as ChargeType['frequency'] }

export function ChargeTypesSection({ canManage }: { canManage: boolean }) {
  const t = useTranslations('settings.charges')
  const { can } = useCan()
  const qc = useQueryClient()
  const types = useChargeTypes(can('payments', 'read'))
  const [form, setForm] = useState(EMPTY)
  const run = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['charge-types'] }),
  })
  if (!can('payments', 'read')) return null

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm">
      <h3 className="font-semibold text-foreground">{t('title')}</h3>
      <p className="text-muted-foreground">{t('help')}</p>
      {(run.isError || types.isError) && <Alert tone="destructive">{t('failed')}</Alert>}
      {types.data?.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-foreground">
          <span><bdi>{c.name}</bdi> · <bdi>{c.value}</bdi> {t(`methods.${c.method}`)} · {t(`frequencies.${c.frequency}`)}</span>
          {canManage && <Button type="button" variant="outline" disabled={run.isPending} onClick={() => run.mutate(() => api.delete(`/api/v1/charges/types/${c.id}`))}>{t('remove')}</Button>}
        </div>
      ))}
      {canManage && (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run.mutate(async () => { await api.post('/api/v1/charges/types', form); setForm(EMPTY) }) }}>
          <input className={FIELD} required minLength={2} maxLength={100} value={form.name} aria-label={t('name')} placeholder={t('name')} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select className={FIELD} value={form.method} aria-label={t('method')} onChange={(e) => setForm({ ...form, method: e.target.value as ChargeType['method'] })}>
            {(['FIXED', 'PER_METER', 'PERCENT'] as const).map((m) => <option key={m} value={m}>{t(`methods.${m}`)}</option>)}
          </select>
          <input className={`${FIELD} w-32`} required inputMode="decimal" value={form.value} aria-label={t('value')} placeholder={t('value')} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          <select className={FIELD} value={form.frequency} aria-label={t('frequency')} onChange={(e) => setForm({ ...form, frequency: e.target.value as ChargeType['frequency'] })}>
            {(['ONCE', 'MONTHLY', 'QUARTERLY', 'YEARLY'] as const).map((f) => <option key={f} value={f}>{t(`frequencies.${f}`)}</option>)}
          </select>
          <Button type="submit" loading={run.isPending}>{t('add')}</Button>
        </form>
      )}
    </section>
  )
}
