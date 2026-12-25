'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  Wand2, Star, StarOff, Building2, DollarSign, MapPin,
  LayoutGrid, ChevronDown, ChevronUp, Search,
} from 'lucide-react'
import {
  useMatchRequests, useRunMatch, useShortlistUnit,
  type MatchFilter,
} from '@/lib/hooks/use-property-matching'
import { useLeads } from '@/lib/hooks/use-leads'
import { useCustomers } from '@/lib/hooks/use-customers'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { StatusBadge } from '@/components/shared/status-badge'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { SearchableSelect } from '@/components/shared/searchable-select'
import { Button } from '@/components/ui/button'
import { useForm } from 'react-hook-form'
import type { PropertyMatchRequest, PropertyMatchResult } from '@/lib/types'
import { useFormatters } from '@/lib/hooks/use-formatters'

const PROPERTY_TYPES = ['RESIDENTIAL', 'COMMERCIAL', 'ADMINISTRATIVE', 'RETAIL', 'LAND', 'OTHER']
const PURPOSES = ['OWN_USE', 'INVESTMENT', 'RENTAL', 'RESALE', 'UNDECIDED']
const FINANCING = ['CASH', 'MORTGAGE', 'INSTALLMENT', 'UNDECIDED']
const REQUEST_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']

const KNOWN_UNIT_TYPES = new Set([
  'APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE',
  'STUDIO', 'OFFICE', 'SHOP', 'WAREHOUSE', 'LAND_PLOT', 'OTHER',
])

const fieldCls =
  'mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

// ─── Score bar ────────────────────────────────────────────────────────────────

function ScoreBar({ score }: { score: number }) {
  const { formatNumber } = useFormatters()
  const color =
    score >= 70 ? 'bg-success' :
    score >= 45 ? 'bg-warning' :
    'bg-muted-foreground/40'

  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <div className={`h-2 rounded-full ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className="w-8 text-end text-xs font-semibold text-foreground tabular-nums">
        {formatNumber(score)}
      </span>
    </div>
  )
}

// ─── Match result card ────────────────────────────────────────────────────────

function MatchResultCard({
  result,
  matchRequestId,
}: {
  result: PropertyMatchResult
  matchRequestId: string
}) {
  const t = useTranslations('propertyMatching')
  const tUnits = useTranslations('units')
  const { formatAmount, formatArea, formatNumber } = useFormatters()
  const shortlist = useShortlistUnit(matchRequestId)
  const [expanded, setExpanded] = useState(false)
  const u = result.unit

  const unitTypeLabel = KNOWN_UNIT_TYPES.has(u.unitType)
    ? tUnits(`types.${u.unitType}`)
    : u.unitType.replace(/_/g, ' ')

  return (
    <div
      className={`rounded-lg border p-4 transition-colors ${
        result.isShortlisted
          ? 'border-warning/40 bg-warning/5'
          : 'border-border bg-card'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{u.project.name}</span>
            <span className="text-xs text-muted-foreground">·</span>
            <span className="text-sm text-foreground tabular-nums">{u.unitNumber}</span>
            <StatusBadge value={u.status} />
          </div>

          <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-muted-foreground tabular-nums">
            <span className="flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              {unitTypeLabel}
              {u.bedrooms != null ? ` · ${t('bedroomsCount', { count: formatNumber(u.bedrooms) })}` : ''}
              {u.area ? ` · ${formatArea(u.area)}` : ''}
            </span>
            <span className="flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-medium text-foreground">{formatAmount(u.price)}</span>
            </span>
            {u.project.city && <span>{u.project.city}</span>}
          </div>

          <div className="mt-2.5">
            <ScoreBar score={result.score} />
          </div>

          {result.reasons.length > 0 && (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                {expanded ? <ChevronUp className="h-3 w-3" aria-hidden="true" /> : <ChevronDown className="h-3 w-3" aria-hidden="true" />}
                {expanded ? t('hideReasons') : t('reasonsCount', { count: result.reasons.length })}
              </button>
              {expanded && (
                <ul className="mt-1.5 space-y-0.5">
                  {result.reasons.map((r, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                      <span className="mt-0.5 text-success">✓</span>
                      {r}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => shortlist.mutate({ unitId: u.id, isShortlisted: !result.isShortlisted })}
          title={result.isShortlisted ? t('removeShortlist') : t('addShortlist')}
          aria-label={result.isShortlisted ? t('removeShortlist') : t('addShortlist')}
          className={`shrink-0 rounded-md p-2 transition-colors ${
            result.isShortlisted
              ? 'bg-warning/15 text-warning hover:bg-warning/25'
              : 'bg-muted text-muted-foreground hover:bg-muted/70'
          }`}
        >
          {result.isShortlisted ? <Star className="h-4 w-4 fill-current" aria-hidden="true" /> : <StarOff className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}

// ─── Match request card ───────────────────────────────────────────────────────

function MatchRequestCard({ req }: { req: PropertyMatchRequest }) {
  const t = useTranslations('propertyMatching')
  const tLeads = useTranslations('leads')
  const { formatDate, formatAmount, formatNumber } = useFormatters()
  const [open, setOpen] = useState(false)
  const shortlisted = req.results.filter((r) => r.isShortlisted).length
  const subject = req.lead ?? req.customer

  const propertyTypeLabel = req.propertyType
    ? (PROPERTY_TYPES.includes(req.propertyType)
        ? tLeads(`propertyTypes.${req.propertyType}`)
        : req.propertyType)
    : null

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between p-4 transition-colors hover:bg-muted/30"
      >
        <div className="flex items-start gap-3 text-start">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {subject?.fullName?.[0] ?? '?'}
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">{subject?.fullName ?? t('unknownSubject')}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {t('matchesSummary', {
                date: formatDate(req.createdAt),
                matches: formatNumber(req.results.length),
                shortlisted: formatNumber(shortlisted),
              })}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {req.budgetMax && (
                <span className="rounded-sm border border-border bg-muted px-1.5 py-0.5 text-xs text-foreground tabular-nums">
                  {t('budgetMaxChip', { amount: formatAmount(req.budgetMax) })}
                </span>
              )}
              {propertyTypeLabel && (
                <span className="rounded-sm border border-border bg-muted px-1.5 py-0.5 text-xs text-foreground">
                  {propertyTypeLabel}
                </span>
              )}
              {req.bedrooms != null && (
                <span className="rounded-sm border border-border bg-muted px-1.5 py-0.5 text-xs text-foreground tabular-nums">
                  {t('bedroomsCount', { count: formatNumber(req.bedrooms) })}
                </span>
              )}
              {req.preferredLocation && (
                <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-muted px-1.5 py-0.5 text-xs text-foreground">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {req.preferredLocation}
                </span>
              )}
            </div>
          </div>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}
      </button>

      {open && (
        <div className="space-y-3 border-t border-border bg-muted/20 p-4">
          {req.results.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">{t('noMatchingUnits')}</p>
          ) : (
            req.results.map((r) => (
              <MatchResultCard key={r.id} result={r} matchRequestId={req.id} />
            ))
          )}
        </div>
      )}
    </div>
  )
}

// ─── Run match form ───────────────────────────────────────────────────────────

type RunFormValues = {
  budgetMin: string
  budgetMax: string
  propertyType: string
  preferredLocation: string
  bedrooms: string
  areaMin: string
  areaMax: string
  purpose: string
  financing: string
  notes: string
}

function RunMatchPanel({ onDone }: { onDone: () => void }) {
  const t = useTranslations('propertyMatching')
  const tLeads = useTranslations('leads')
  const tCommon = useTranslations('common')
  const runMatch = useRunMatch()
  const [leadId, setLeadId] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [formError, setFormError] = useState('')
  const { data: leadsData, isLoading: leadsLoading } = useLeads({ limit: 100 })
  const { data: customersData, isLoading: customersLoading } = useCustomers({ limit: 100 })

  const leadOptions = useMemo(
    () =>
      (leadsData?.data ?? []).map((l) => ({
        value: l.id,
        label: l.fullName,
        subtitle: l.phone ?? l.email ?? undefined,
      })),
    [leadsData],
  )
  const customerOptions = useMemo(
    () =>
      (customersData?.data ?? []).map((c) => ({
        value: c.id,
        label: c.fullName,
        subtitle: c.phone ?? c.email ?? undefined,
      })),
    [customersData],
  )

  const { register, handleSubmit, formState: { isSubmitting } } = useForm<RunFormValues>()

  const onSubmit = async (v: RunFormValues) => {
    setFormError('')
    if (!leadId && !customerId) {
      setFormError(t('errors.subjectRequired'))
      return
    }
    try {
      await runMatch.mutateAsync({
        leadId: leadId || undefined,
        customerId: customerId || undefined,
        budgetMin: v.budgetMin ? Number(v.budgetMin) : undefined,
        budgetMax: v.budgetMax ? Number(v.budgetMax) : undefined,
        propertyType: v.propertyType || undefined,
        preferredLocation: v.preferredLocation || undefined,
        bedrooms: v.bedrooms ? Number(v.bedrooms) : undefined,
        areaMin: v.areaMin ? Number(v.areaMin) : undefined,
        areaMax: v.areaMax ? Number(v.areaMax) : undefined,
        purpose: v.purpose || undefined,
        financing: v.financing || undefined,
        notes: v.notes || undefined,
      })
      onDone()
    } catch {
      setFormError(t('errors.matchFailed'))
    }
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
        <Wand2 className="h-4 w-4 text-accent" aria-hidden="true" />
        {t('panelTitle')}
      </h2>
      {formError && (
        <div role="alert" className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {formError}
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.leadId')}</label>
          <div className="mt-1">
            <SearchableSelect
              options={leadOptions}
              value={leadId}
              onChange={(val) => { setLeadId(val); if (val) setCustomerId('') }}
              placeholder={t('fields.selectLead')}
              searchPlaceholder={tCommon('searchOptions')}
              emptyLabel={tCommon('noMatches')}
              clearLabel={tCommon('clearSelection')}
              loading={leadsLoading}
              loadingLabel={tCommon('loading')}
              allowClear
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.customerId')}</label>
          <div className="mt-1">
            <SearchableSelect
              options={customerOptions}
              value={customerId}
              onChange={(val) => { setCustomerId(val); if (val) setLeadId('') }}
              placeholder={t('fields.selectCustomer')}
              searchPlaceholder={tCommon('searchOptions')}
              emptyLabel={tCommon('noMatches')}
              clearLabel={tCommon('clearSelection')}
              loading={customersLoading}
              loadingLabel={tCommon('loading')}
              allowClear
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.propertyType')}</label>
          <select {...register('propertyType')} className={fieldCls}>
            <option value="">{t('anyOption')}</option>
            {PROPERTY_TYPES.map((pt) => (
              <option key={pt} value={pt}>{tLeads(`propertyTypes.${pt}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.budgetMin')}</label>
          <input {...register('budgetMin')} dir="ltr" type="number" className={`${fieldCls} tabular-nums`} placeholder="0" />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.budgetMax')}</label>
          <input {...register('budgetMax')} dir="ltr" type="number" className={`${fieldCls} tabular-nums`} placeholder="0" />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.bedrooms')}</label>
          <input {...register('bedrooms')} dir="ltr" type="number" min={0} className={`${fieldCls} tabular-nums`} />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.areaMin')}</label>
          <input {...register('areaMin')} dir="ltr" type="number" className={`${fieldCls} tabular-nums`} />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.areaMax')}</label>
          <input {...register('areaMax')} dir="ltr" type="number" className={`${fieldCls} tabular-nums`} />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.location')}</label>
          <input {...register('preferredLocation')} className={fieldCls} placeholder={t('fields.locationPlaceholder')} />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.purpose')}</label>
          <select {...register('purpose')} className={fieldCls}>
            <option value="">{t('anyOption')}</option>
            {PURPOSES.map((p) => (
              <option key={p} value={p}>{tLeads(`purposes.${p}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.financing')}</label>
          <select {...register('financing')} className={fieldCls}>
            <option value="">{t('anyOption')}</option>
            {FINANCING.map((f) => (
              <option key={f} value={f}>{tLeads(`financingOptions.${f}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t('fields.notes')}</label>
          <input {...register('notes')} className={fieldCls} />
        </div>

        <div className="flex justify-end pt-1 sm:col-span-3">
          <Button type="submit" disabled={isSubmitting}>
            <Search className="h-4 w-4" aria-hidden="true" />
            {isSubmitting ? t('matching') : t('findMatches')}
          </Button>
        </div>
      </form>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function PropertyMatchingClient() {
  const t = useTranslations('propertyMatching')
  const { formatNumber } = useFormatters()
  const [filter, setFilter] = useState<MatchFilter>({ page: 1, limit: 20 })
  const [showForm, setShowForm] = useState(false)

  const { data, isLoading, isError, refetch } = useMatchRequests(filter)
  const requests = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button type="button" onClick={() => setShowForm((v) => !v)} className="whitespace-nowrap shrink-0">
            <Wand2 className="h-4 w-4" aria-hidden="true" />
            {showForm ? t('closeForm') : t('runMatch')}
          </Button>
        }
      />

      {showForm && <RunMatchPanel onDone={() => setShowForm(false)} />}

      {!showForm && requests.length === 0 && !isLoading && !isError && (
        <div className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-card p-6 sm:grid-cols-4">
          {[
            { step: 1, label: t('steps.step1Title'), desc: t('steps.step1Desc') },
            { step: 2, label: t('steps.step2Title'), desc: t('steps.step2Desc') },
            { step: 3, label: t('steps.step3Title'), desc: t('steps.step3Desc') },
            { step: 4, label: t('steps.step4Title'), desc: t('steps.step4Desc') },
          ].map((s) => (
            <div key={s.step} className="text-center">
              <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-sm font-semibold text-primary tabular-nums">
                {formatNumber(s.step)}
              </div>
              <p className="text-sm font-medium text-foreground">{s.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <select
          aria-label={t('allStatuses')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}
        >
          <option value="">{t('allStatuses')}</option>
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>{t(`statuses.${s}`)}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-lg border border-border bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title={t('noRequests')}
          description={t('noRequestsDesc')}
        />
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <MatchRequestCard key={req.id} req={req} />
          ))}
        </div>
      )}

      {meta && meta.pages > 1 && (
        <Pagination
          page={meta.page}
          pages={meta.pages}
          total={meta.total}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}
    </div>
  )
}
