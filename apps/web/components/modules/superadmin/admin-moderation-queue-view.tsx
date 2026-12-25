'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { Search, Clock } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AdminModerationBadge,
  AdminTrustBadge,
} from '@/components/modules/superadmin/admin-status-badges'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { formatMoney } from '@/lib/currency'

export function AdminModerationQueueView() {
  const t = useTranslations('superadmin')
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const { formatNumber } = useFormatters()
  const { listings, settings } = useSuperadminState()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('QUEUE')
  const [trustFilter, setTrustFilter] = useState('ALL')
  const [cityFilter, setCityFilter] = useState('ALL')

  const cities = Array.from(new Set(listings.map((l) => l.city))).sort()

  const filtered = [...listings]
    .filter((item) => {
      if (statusFilter === 'QUEUE') {
        if (
          item.status !== 'PENDING_REVIEW' &&
          item.status !== 'RESUBMISSION_REQUIRED' &&
          item.status !== 'APPEALED'
        ) {
          return false
        }
      } else if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false
      }
      if (trustFilter === 'TRUSTED' && !item.organizationTrusted) return false
      if (trustFilter === 'STANDARD' && item.organizationTrusted) return false
      if (cityFilter !== 'ALL' && item.city !== cityFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const hit =
          item.titleEn.toLowerCase().includes(q) ||
          item.titleAr.toLowerCase().includes(q) ||
          item.unitNumber.toLowerCase().includes(q) ||
          item.organizationName.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q)
        if (!hit) return false
      }
      return true
    })
    .sort((a, b) => b.slaAgeHours - a.slaAgeHours)

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('moderation.title')}
        description={t('moderation.subtitle')}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('moderation.filters.searchPlaceholder')}
            className="ps-9"
          />
        </div>

        <select
          aria-label={t('moderation.filters.status')}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="QUEUE">{t('moderation.filters.status')}: Active Queue</option>
          <option value="ALL">{t('common.all')}</option>
          <option value="PENDING_REVIEW">{t('moderationStatuses.PENDING_REVIEW')}</option>
          <option value="RESUBMISSION_REQUIRED">{t('moderationStatuses.RESUBMISSION_REQUIRED')}</option>
          <option value="APPEALED">{t('moderationStatuses.APPEALED')}</option>
          <option value="PUBLISHED">{t('moderationStatuses.PUBLISHED')}</option>
          <option value="REJECTED">{t('moderationStatuses.REJECTED')}</option>
          <option value="SUSPENDED">{t('moderationStatuses.SUSPENDED')}</option>
        </select>

        <select
          aria-label={t('moderation.filters.trust')}
          value={trustFilter}
          onChange={(e) => setTrustFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('moderation.filters.trust')}: {t('common.all')}</option>
          <option value="TRUSTED">{t('organizations.filters.trustedOnly')}</option>
          <option value="STANDARD">{t('organizations.filters.standardOnly')}</option>
        </select>

        <select
          aria-label={t('moderation.filters.city')}
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('moderation.filters.city')}: {t('common.all')}</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <DataTableCard>
        <DataTableHead>
          <tr>
            <DataTableHeaderCell>{t('moderation.cols.listing')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('moderation.cols.type')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('moderation.cols.price')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('moderation.cols.trust')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('moderation.cols.age')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('moderation.cols.status')}</DataTableHeaderCell>
            <DataTableHeaderCell align="end">{t('common.actions')}</DataTableHeaderCell>
          </tr>
        </DataTableHead>
        <DataTableBody>
          {filtered.map((item) => {
            const overdue = item.slaAgeHours > settings.slaTargetHours
            return (
              <tr key={item.id} className="text-[13px] transition-colors hover:bg-muted/40">
                <td className="px-4 py-2.5">
                  <Link
                    href={`/admin/moderation/${item.id}`}
                    className="font-semibold text-foreground hover:text-primary"
                  >
                    {item.unitNumber} · {locale === 'ar' ? item.titleAr : item.titleEn}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {item.projectName} · {item.organizationName}
                  </div>
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-xs text-muted-foreground">
                  <div className="text-foreground font-medium">{item.propertyType}</div>
                  <div>{item.city}</div>
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap font-medium tabular-nums">
                  {formatMoney(item.price, item.currency, { locale })}
                </td>
                <td className="px-4 py-2.5">
                  <AdminTrustBadge isTrusted={item.organizationTrusted} />
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-xs tabular-nums">
                  <span className={overdue ? 'inline-flex items-center gap-1 font-semibold text-warning' : 'inline-flex items-center gap-1 text-muted-foreground'}>
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {t('common.hoursAgo', { hours: formatNumber(item.slaAgeHours) })}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <AdminModerationBadge status={item.status} />
                </td>
                <td className="px-4 py-2.5 text-end">
                  <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                    <Link href={`/admin/moderation/${item.id}`}>{t('common.review')}</Link>
                  </Button>
                </td>
              </tr>
            )
          })}
          {filtered.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-xs text-muted-foreground">
                {t('common.noResults')}
              </td>
            </tr>
          )}
        </DataTableBody>
      </DataTableCard>
    </div>
  )
}
