'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrgSettings, useUpdateOrgSettings, type SalesRules, type CollectionRules } from '@/lib/hooks/use-settings'

const ROLES = ['SALES_MANAGER', 'SALES_AGENT', 'MARKETING_MANAGER', 'ACCOUNTANT', 'PROPERTY_MANAGER', 'VIEWER']
const FIELD = 'h-9 w-full max-w-xs rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60'
const FEES = ['NONE', 'FIXED', 'PERCENT_PER_MONTH'] as const
const ASSIGNMENT = ['OFF', 'ROUND_ROBIN', 'LEAST_BUSY'] as const

export function SalesRulesSection({ canManage }: { canManage: boolean }) {
  const t = useTranslations('settings.sales')
  const tRoles = useTranslations('team.roles')
  const { data: org, isLoading, isError, refetch } = useOrgSettings()
  const update = useUpdateOrgSettings()
  const [assignment, setAssignment] = useState<SalesRules['leadAssignment']>('OFF')
  const [limit, setLimit] = useState('')
  const [seesAll, setSeesAll] = useState(false)
  const [holdDays, setHoldDays] = useState('')
  const [minDeposit, setMinDeposit] = useState('')
  const [approval, setApproval] = useState(false)
  const [formTerms, setFormTerms] = useState('')
  const [grace, setGrace] = useState('')
  const [feeType, setFeeType] = useState<CollectionRules['lateFeeType']>('NONE')
  const [fee, setFee] = useState('')
  const [redeposit, setRedeposit] = useState(true)
  const [rescheduleApprovers, setRescheduleApprovers] = useState<string[]>([])

  const [agentRate, setAgentRate] = useState('')
  const [managerRate, setManagerRate] = useState('')
  const [approvers, setApprovers] = useState<string[]>([])
  const [payers, setPayers] = useState<string[]>([])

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
    setFormTerms(r?.formTerms ?? '')
    const c = org.settings?.collections
    setGrace(c?.graceDays?.toString() ?? '0')
    setFeeType(c?.lateFeeType ?? 'NONE')
    setFee(c?.lateFeeValue ? c.lateFeeValue.toString() : '')
    setRedeposit(c?.redepositBounced ?? true)
    setRescheduleApprovers(c?.rescheduleApproverRoles ?? [])
    const m = org.settings?.commissions
    setAgentRate(m?.agentRate ? m.agentRate.toString() : '')
    setManagerRate(m?.managerRate ? m.managerRate.toString() : '')
    setApprovers(m?.approverRoles ?? [])
    setPayers(m?.payerRoles ?? [])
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
            collections: {
              graceDays: Number(grace || 0),
              lateFeeType: feeType,
              lateFeeValue: feeType === 'NONE' ? 0 : Number(fee || 0),
              redepositBounced: redeposit,
              rescheduleApproverRoles: rescheduleApprovers,
            },
            reservations: {
              holdDays: holdDays === '' ? null : Number(holdDays),
              minDeposit: minDeposit === '' ? null : Number(minDeposit),
              agentNeedsApproval: approval,
              formTerms,
            },
            commissions: {
              agentRate: Number(agentRate || 0),
              managerRate: Number(managerRate || 0),
              approverRoles: approvers,
              payerRoles: payers,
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
          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <span className="block">{t('formTerms')}</span>
            <textarea rows={8} maxLength={8000} dir="auto" value={formTerms} disabled={!canManage} className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60" onChange={(e) => setFormTerms(e.target.value)} />
            <span className="block text-xs font-normal text-muted-foreground">{t('formTermsHint')}</span>
          </label>
        </fieldset>

        <fieldset className="space-y-6 border-t border-border pt-5">
          <legend className="text-sm font-semibold text-foreground">{t('collections')}</legend>
          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <span className="block">{t('grace')}</span>
            <input type="number" min={0} max={90} step={1} inputMode="numeric" value={grace} disabled={!canManage} className={FIELD} onChange={(e) => setGrace(e.target.value)} />
            <span className="block text-xs font-normal text-muted-foreground">{t('graceHint')}</span>
          </label>
          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <span className="block">{t('lateFee')}</span>
            <select value={feeType} disabled={!canManage} className={FIELD} onChange={(e) => setFeeType(e.target.value as CollectionRules['lateFeeType'])}>
              {FEES.map((f) => <option key={f} value={f}>{t(`fees.${f}`)}</option>)}
            </select>
            <span className="block text-xs font-normal text-muted-foreground">{t('lateFeeHint')}</span>
          </label>
          {feeType !== 'NONE' && (
            <label className="block space-y-1.5 text-sm font-medium text-foreground">
              <span className="block">{t(feeType === 'FIXED' ? 'feeAmount' : 'feePercent')}</span>
              <input type="number" min={0} step="any" inputMode="decimal" required value={fee} disabled={!canManage} className={FIELD} onChange={(e) => setFee(e.target.value)} />
            </label>
          )}
          <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
            <Checkbox checked={redeposit} disabled={!canManage} onChange={(e) => setRedeposit(e.target.checked)} />
            {t('redeposit')}
          </label>
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-foreground">{t('rescheduleApprovers')}</legend>
            <div className="flex flex-wrap gap-x-5">
              {ROLES.map((role) => (
                <label key={role} className="flex min-h-8 cursor-pointer items-center gap-2 text-sm text-foreground">
                  <Checkbox checked={rescheduleApprovers.includes(role)} disabled={!canManage} onChange={(e) => setRescheduleApprovers(e.target.checked ? [...rescheduleApprovers, role] : rescheduleApprovers.filter((r) => r !== role))} />
                  {tRoles(role)}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{t('rescheduleHint')}</p>
          </fieldset>
        </fieldset>

        <fieldset className="space-y-6 border-t border-border pt-5">
          <legend className="text-sm font-semibold text-foreground">{t('commissions')}</legend>
          {([['agentRate', agentRate, setAgentRate], ['managerRate', managerRate, setManagerRate]] as const).map(([key, value, set]) => (
            <label key={key} className="block space-y-1.5 text-sm font-medium text-foreground">
              <span className="block">{t(key)}</span>
              <input type="number" min={0} max={100} step="any" inputMode="decimal" value={value} disabled={!canManage} className={FIELD} onChange={(e) => set(e.target.value)} />
            </label>
          ))}
          <p className="text-xs text-muted-foreground">{t('ratesHint')}</p>
          {([['approvers', approvers, setApprovers], ['payers', payers, setPayers]] as const).map(([key, chosen, set]) => (
            <fieldset key={key} className="space-y-1.5">
              <legend className="text-sm font-medium text-foreground">{t(key)}</legend>
              <div className="flex flex-wrap gap-x-5">
                {ROLES.map((role) => (
                  <label key={role} className="flex min-h-8 cursor-pointer items-center gap-2 text-sm text-foreground">
                    <Checkbox checked={chosen.includes(role)} disabled={!canManage} onChange={(e) => set(e.target.checked ? [...chosen, role] : chosen.filter((r) => r !== role))} />
                    {tRoles(role)}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <p className="text-xs text-muted-foreground">{t('stepsHint')}</p>
        </fieldset>

        {update.isError && <Alert tone="destructive">{t('saveFailed')}</Alert>}
        {update.isSuccess && <Alert tone="success">{t('saved')}</Alert>}

        {canManage && <Button type="submit" loading={update.isPending}>{t('save')}</Button>}
      </form>
    </Card>
  )
}
