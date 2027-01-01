'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

type Rules = { feeType: 'FIXED' | 'PERCENT'; feeValue: string; minPaidPct: number; blockOverdue: boolean; blockUnpaidCharges: boolean }
const FIELD = 'min-h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground'
const URL = '/api/v1/transfers/rules'

export function TransferRulesSection({ canManage }: { canManage: boolean }) {
  const t = useTranslations('settings.transfer')
  const qc = useQueryClient()
  const [edit, setEdit] = useState<Rules | null>(null)
  const saved = useQuery({ queryKey: ['transfer-rules'], queryFn: async () => (await api.get<Rules>(URL)).data })
  const save = useMutation({
    mutationFn: (rules: Rules) => api.put(URL, rules),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['transfer-rules'] }); setEdit(null) },
  })
  const rules = edit ?? saved.data
  if (!rules) return saved.isError ? <Alert tone="destructive">{t('failed')}</Alert> : null
  const set = (change: Partial<Rules>) => setEdit({ ...rules, ...change })

  return (
    <form className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm text-foreground" onSubmit={(e) => { e.preventDefault(); save.mutate(rules) }}>
      <h3 className="font-semibold">{t('title')}</h3>
      {save.isError && <Alert tone="destructive">{t('failed')}</Alert>}
      <fieldset disabled={!canManage} className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span>{t('fee')}</span>
          <input className={`${FIELD} w-28`} inputMode="decimal" required value={rules.feeValue} aria-label={t('fee')} onChange={(e) => set({ feeValue: e.target.value })} />
          <select className={FIELD} value={rules.feeType} aria-label={t('feeType')} onChange={(e) => set({ feeType: e.target.value as Rules['feeType'] })}>
            <option value="PERCENT">{t('percent')}</option>
            <option value="FIXED">{t('fixed')}</option>
          </select>
        </div>
        <label className="flex flex-wrap items-center gap-2">
          {t('minPaid')}
          <input className={`${FIELD} w-24`} type="number" min={0} max={100} step="0.01" required value={rules.minPaidPct} onChange={(e) => set({ minPaidPct: Number(e.target.value) })} />
        </label>
        {(['blockOverdue', 'blockUnpaidCharges'] as const).map((key) => (
          <label key={key} className="flex min-h-9 items-center gap-2">
            <input type="checkbox" checked={rules[key]} onChange={(e) => set({ [key]: e.target.checked })} />
            {t(key)}
          </label>
        ))}
        {canManage && <Button type="submit" loading={save.isPending} disabled={!edit}>{t('save')}</Button>}
      </fieldset>
    </form>
  )
}
