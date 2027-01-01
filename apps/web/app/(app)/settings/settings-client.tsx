'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Building2, Handshake, SlidersHorizontal, Save, Plus, CheckCircle2, Store } from 'lucide-react'
import {
  useOrgSettings,
  useUpdateOrgSettings,
  useLeadScoringRules,
  useUpsertScoringRule,
} from '@/lib/hooks/use-settings'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
  DataTableSkeleton,
  LoadErrorBanner,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { TemplatesSection } from '@/components/modules/settings/templates-section'
import { ChargeTypesSection } from '@/components/modules/settings/charge-types-section'
import { TransferRulesSection } from '@/components/modules/settings/transfer-rules-section'
import { FollowUpRulesSection } from '@/components/modules/settings/follow-up-rules-section'
import { SalesRulesSection } from '@/components/modules/settings/sales-rules-section'
import { MarketplaceSettingsSection } from '@/components/modules/marketplace/marketplace-settings-section'
import { cn } from '@/lib/utils'

const CURRENCIES = ['EGP', 'USD', 'EUR', 'SAR', 'AED'] as const
const TIMEZONES = ['Africa/Cairo', 'Asia/Riyadh', 'Asia/Dubai', 'UTC'] as const

type SettingsTab = 'organization' | 'sales' | 'scoring' | 'marketplace'

// ─── Org profile section ──────────────────────────────────────────────────────

function OrgSection({ canManage }: { canManage: boolean }) {
  const t = useTranslations('settings')
  const tErrors = useTranslations('errors')
  const tNotif = useTranslations('notifications')
  const { data: org, isLoading, isError, refetch } = useOrgSettings()
  const update = useUpdateOrgSettings()
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState('EGP')
  const [timezone, setTimezone] = useState('Africa/Cairo')
  const [notifEmail, setNotifEmail] = useState(false)
  const [notifWa, setNotifWa] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    if (!org) return
    setName(org.name)
    setCurrency(org.settings?.currency ?? 'EGP')
    setTimezone(org.settings?.timezone ?? 'Africa/Cairo')
    setNotifEmail(org.settings?.notificationEmail ?? false)
    setNotifWa(org.settings?.notificationWhatsApp ?? false)
  }, [org])

  async function save() {
    setSaveError('')
    setSavedNotice(false)
    try {
      await update.mutateAsync({
        name,
        settings: { currency, timezone, notificationEmail: notifEmail, notificationWhatsApp: notifWa },
      })
      setSavedNotice(true)
    } catch {
      setSaveError(tErrors('saveFailed'))
    }
  }

  if (isLoading) {
    return <DataTableSkeleton rows={3} />
  }

  if (isError) {
    return <LoadErrorBanner onRetry={() => void refetch()} />
  }

  return (
    <div className="space-y-6 rounded-lg border border-border bg-card p-6">
      <h2 className="text-sm font-semibold text-foreground">{t('orgProfile')}</h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="org-name" className="text-xs font-medium text-muted-foreground">
            {t('name')}
          </label>
          <input
            id="org-name"
            disabled={!canManage}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="org-currency" className="text-xs font-medium text-muted-foreground">
            {t('currency')}
          </label>
          <select
            id="org-currency"
            disabled={!canManage}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>{t(`currencies.${c}`)}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="org-timezone" className="text-xs font-medium text-muted-foreground">
            {t('timezone')}
          </label>
          <select
            id="org-timezone"
            disabled={!canManage}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{t(`timezones.${tz}`)}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2.5 border-t border-border pt-5">
        <p className="text-xs font-medium text-muted-foreground">{t('notifications')}</p>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            disabled={!canManage}
            className="h-4 w-4 rounded border-input accent-primary disabled:opacity-60"
            checked={notifEmail}
            onChange={(e) => setNotifEmail(e.target.checked)}
          />
          {t('notifEmail')}
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            disabled={!canManage}
            className="h-4 w-4 rounded border-input accent-primary disabled:opacity-60"
            checked={notifWa}
            onChange={(e) => setNotifWa(e.target.checked)}
          />
          {t('notifWhatsapp')}
        </label>
      </div>

      {saveError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {saveError}
        </div>
      )}

      {canManage && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="button" onClick={save} loading={update.isPending}>
            <Save className="h-4 w-4" aria-hidden="true" />
            {update.isPending ? t('saving') : t('save')}
          </Button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs text-success">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {tNotif('saved')}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Lead scoring rules section ───────────────────────────────────────────────

function ScoringRulesSection({ canManage }: { canManage: boolean }) {
  const t = useTranslations('settings')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { formatNumber } = useFormatters()
  const { data: rules, isLoading, isError, refetch } = useLeadScoringRules()
  const upsert = useUpsertScoringRule()
  const [newSignal, setNewSignal] = useState('')
  const [newPoints, setNewPoints] = useState('10')
  const [ruleError, setRuleError] = useState('')

  async function addRule() {
    if (!newSignal.trim()) return
    setRuleError('')
    try {
      await upsert.mutateAsync({ signal: newSignal.trim(), points: Number(newPoints) })
      setNewSignal('')
      setNewPoints('10')
    } catch {
      setRuleError(tErrors('saveFailed'))
    }
  }

  return (
    <div className="space-y-5 rounded-lg border border-border bg-card p-6">
      <h2 className="text-sm font-semibold text-foreground">{t('scoringRules')}</h2>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">{tCommon('loading')}</div>
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !rules?.length ? (
        <p className="text-sm text-muted-foreground">{t('noScoringRules')}</p>
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('signal')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('points')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {rules.map((r) => (
              <tr key={r.id} className="transition-colors hover:bg-muted/40">
                <td dir="ltr" className="px-4 py-2.5 font-mono text-xs text-foreground">
                  {r.signal}
                </td>
                <td className="px-4 py-2.5 text-end tabular-nums">
                  <span
                    className={cn(
                      'text-xs font-semibold',
                      r.points > 0 ? 'text-success' : 'text-destructive',
                    )}
                  >
                    {r.points > 0 ? `+${formatNumber(r.points)}` : formatNumber(r.points)}
                  </span>
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTableCard>
      )}

      {ruleError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {ruleError}
        </div>
      )}

      {canManage && (
        <div className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
          <div className="space-y-1.5">
            <label htmlFor="rule-signal" className="text-xs font-medium text-muted-foreground">
              {t('signal')}
            </label>
            <input
              id="rule-signal"
              dir="ltr"
              className="h-9 w-52 rounded-md border border-input bg-background px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={newSignal}
              onChange={(e) => setNewSignal(e.target.value)}
              placeholder={t('signalPlaceholder')}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rule-points" className="text-xs font-medium text-muted-foreground">
              {t('points')}
            </label>
            <input
              id="rule-points"
              dir="ltr"
              type="number"
              className="h-9 w-24 rounded-md border border-input bg-background px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={newPoints}
              onChange={(e) => setNewPoints(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={addRule}
            loading={upsert.isPending}
            disabled={!newSignal.trim()}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t('addRule')}
          </Button>
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function SettingsClient() {
  const t = useTranslations('settings')
  const tPub = useTranslations('publishing')
  const searchParams = useSearchParams()
  const { can } = useCan()
  const canManage = can('settings', 'update')
  const initialTab = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    initialTab === 'marketplace' || initialTab === 'scoring' || initialTab === 'sales' ? initialTab : 'organization',
  )

  useEffect(() => {
    const param = searchParams.get('tab')
    if (param === 'marketplace' || param === 'scoring' || param === 'sales' || param === 'organization') {
      setActiveTab(param)
    }
  }, [searchParams])

  const tabs: { key: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'organization', label: t('orgProfile'), icon: Building2 },
    { key: 'sales', label: t('sales.tab'), icon: Handshake },
    { key: 'scoring', label: t('scoringRules'), icon: SlidersHorizontal },
    { key: 'marketplace', label: tPub('optInTitle'), icon: Store },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        className="mb-0"
      />

      <div
        role="tablist"
        aria-label={t('title')}
        className="flex flex-wrap gap-1 border-b border-border"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          )
        })}
      </div>

      <div role="tabpanel">
        {activeTab === 'organization' ? (
          <OrgSection canManage={canManage} />
        ) : activeTab === 'sales' ? (
          <div className="space-y-4">
            <SalesRulesSection canManage={canManage} />
            <FollowUpRulesSection canManage={canManage} />
            <TransferRulesSection canManage={canManage} />
            <ChargeTypesSection canManage={canManage} />
            {canManage && <TemplatesSection />}
          </div>
        ) : activeTab === 'scoring' ? (
          <ScoringRulesSection canManage={canManage} />
        ) : (
          <MarketplaceSettingsSection canManage={canManage} />
        )}
      </div>
    </div>
  )
}
