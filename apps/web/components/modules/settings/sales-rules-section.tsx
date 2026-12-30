'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrgSettings, useUpdateOrgSettings, type SalesRules } from '@/lib/hooks/use-settings'

const FIELD = 'h-9 w-full max-w-xs rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60'
const ASSIGNMENT = ['OFF', 'ROUND_ROBIN', 'LEAST_BUSY'] as const

export function SalesRulesSection({ canManage }: { canManage: boolean }) {
  const t = useTranslations('settings.sales')
  const { data: org, isLoading, isError, refetch } = useOrgSettings()
  const update = useUpdateOrgSettings()
  const [assignment, setAssignment] = useState<SalesRules['leadAssignment']>('OFF')
  const [limit, setLimit] = useState('')
  const [seesAll, setSeesAll] = useState(false)
  const [holdDays, setHoldDays] = useState('')
  const [minDeposit, setMinDeposit] = useState('')
  const [approval, setApproval] = useState(false)

  useEffect(() => {
    if (!org) return
    const s = org.settings?.sales
    setAssignment(s?.leadAssignment ?? 'OFF')
    setLimit(s?.maxAgentDiscountPct?.toString() ?? '')
    setSeesAll(s?.agentSeesAll ?? false)
    const r = org.settings?.reservations
    setHoldDays(r?.holdDays?.toString() ?? '')
    setMinDeposit(r?.minDeposit?.toString() ?? '')
    setApproval(r?.agentNeedsApproval ?? false)
  }, [org])

  if (isLoading) return <Skeleton className="h-64 w-full" />
  if (isError) return <LoadErrorBanner onRetry={() => void refetch()} />

  return (
    <Card className="space-y-6 p-6">
      <form
        className="space-y-6"
        onChange={() => update.reset()}
        onSubmit={(e) => {
          e.preventDefault()
          update.mutate({ settings: {
            sales: {
              leadAssignment: assignment,
              maxAgentDiscountPct: limit === '' ? null : Number(limit),
              agentSeesAll: seesAll,
            },
            reservations: {
              holdDays: holdDays === '' ? null : Number(holdDays),
              minDeposit: minDeposit === '' ? null : Number(minDeposit),
              agentNeedsApproval: approval,
            },
          } })
        }}
      >
        <label className="block space-y-1.5 text-sm font-medium text-foreground">
          <span className="block">{t('assignment')}</span>
          <select
            value={assignment}
            disabled={!canManage}
            className={FIELD}
            onChange={(e) => setAssignment(e.target.value as SalesRules['leadAssignment'])}
          >
            {ASSIGNMENT.map((a) => <option key={a} value={a}>{t(`assignments.${a}`)}</option>)}
          </select>
          <span className="block text-xs font-normal text-muted-foreground">{t('assignmentHint')}</span>
        </label>

        <label className="block space-y-1.5 text-sm font-medium text-foreground">
          <span className="block">{t('discount')}</span>
          <input
            type="number"
            min={0}
            max={100}
            step="0.1"
            inputMode="decimal"
            value={limit}
            disabled={!canManage}
            className={FIELD}
            onChange={(e) => setLimit(e.target.value)}
          />
          <span className="block text-xs font-normal text-muted-foreground">{t('discountHint')}</span>
        </label>

        <div className="space-y-1.5">
          <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
            <Checkbox checked={seesAll} disabled={!canManage} onChange={(e) => setSeesAll(e.target.checked)} />
            {t('seesAll')}
          </label>
          <p className="text-xs text-muted-foreground">{t('seesAllHint')}</p>
        </div>

        <fieldset className="space-y-6 border-t border-border pt-5">
          <legend className="text-sm font-semibold text-foreground">{t('holds')}</legend>
          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <span className="block">{t('holdDays')}</span>
            <input type="number" min={1} max={365} step={1} inputMode="numeric" value={holdDays} disabled={!canManage} className={FIELD} onChange={(e) => setHoldDays(e.target.value)} />
            <span className="block text-xs font-normal text-muted-foreground">{t('holdDaysHint')}</span>
          </label>
          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <span className="block">{t('minDeposit')}</span>
            <input type="number" min={1} step="any" inputMode="decimal" value={minDeposit} disabled={!canManage} className={FIELD} onChange={(e) => setMinDeposit(e.target.value)} />
            <span className="block text-xs font-normal text-muted-foreground">{t('minDepositHint')}</span>
          </label>
          <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
            <Checkbox checked={approval} disabled={!canManage} onChange={(e) => setApproval(e.target.checked)} />
            {t('approval')}
          </label>
        </fieldset>

        {update.isError && <Alert tone="destructive">{t('saveFailed')}</Alert>}
        {update.isSuccess && <Alert tone="success">{t('saved')}</Alert>}

        {canManage && <Button type="submit" loading={update.isPending}>{t('save')}</Button>}
      </form>
    </Card>
  )
}
