'use client'
import { useTranslations } from 'next-intl'
import { Search, X } from 'lucide-react'
import type { LeadsFilter } from '@/lib/hooks/use-leads'

const STATUSES = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'UNQUALIFIED',
  'VIEWING_SCHEDULED',
  'VIEWING_COMPLETED',
  'NEGOTIATION',
  'RESERVED',
  'WON',
  'LOST',
]
const SOURCES = [
  'WEBSITE',
  'FACEBOOK',
  'INSTAGRAM',
  'WHATSAPP',
  'GOOGLE_ADS',
  'PROPERTY_PORTAL',
  'REFERRAL',
  'PHONE',
  'WALK_IN',
  'MANUAL',
  'IMPORT',
  'OTHER',
]
const TEMPERATURES = ['HOT', 'WARM', 'COLD']

interface Props {
  filter: LeadsFilter
  onChange: (f: LeadsFilter) => void
}

export function LeadsFilters({ filter, onChange }: Props) {
  const t = useTranslations('leads')
  const tCommon = useTranslations('common')

  const set = (key: keyof LeadsFilter, val: string | undefined) =>
    onChange({ ...filter, [key]: val || undefined, page: 1 })

  const hasActive = !!(
    filter.status ||
    filter.source ||
    filter.temperature ||
    filter.search ||
    filter.overdueFollowup
  )

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search */}
      <div className="relative min-w-[220px]">
        <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
          value={filter.search ?? ''}
          onChange={(e) => set('search', e.target.value)}
          className="w-full rounded-md border border-border bg-background ps-8 pe-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Status */}
      <select
        aria-label={t('allStatuses')}
        value={filter.status ?? ''}
        onChange={(e) => set('status', e.target.value)}
        className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">{t('allStatuses')}</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>{t(`statuses.${s}`)}</option>
        ))}
      </select>

      {/* Temperature */}
      <select
        aria-label={t('allTemps')}
        value={filter.temperature ?? ''}
        onChange={(e) => set('temperature', e.target.value)}
        className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">{t('allTemps')}</option>
        {TEMPERATURES.map((temp) => (
          <option key={temp} value={temp}>{t(`temperatures.${temp}`)}</option>
        ))}
      </select>

      {/* Source */}
      <select
        aria-label={t('allSources')}
        value={filter.source ?? ''}
        onChange={(e) => set('source', e.target.value)}
        className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">{t('allSources')}</option>
        {SOURCES.map((s) => (
          <option key={s} value={s}>{t(`sources.${s}`)}</option>
        ))}
      </select>

      {/* Overdue toggle */}
      <button
        type="button"
        onClick={() => onChange({ ...filter, overdueFollowup: !filter.overdueFollowup, page: 1 })}
        aria-pressed={!!filter.overdueFollowup}
        className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
          filter.overdueFollowup
            ? 'border-red-400 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'
            : 'border-border bg-background text-foreground hover:bg-muted'
        }`}
      >
        {t('overdue')}
      </button>

      {/* Clear */}
      {hasActive && (
        <button
          type="button"
          onClick={() => onChange({ page: 1, limit: filter.limit, isArchived: filter.isArchived })}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" /> {tCommon('clearFilters')}
        </button>
      )}
    </div>
  )
}
