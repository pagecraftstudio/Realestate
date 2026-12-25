'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Search } from 'lucide-react'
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
  AdminOrgStatusBadge,
  AdminParticipationBadge,
  AdminTrustBadge,
} from '@/components/modules/superadmin/admin-status-badges'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'

export function AdminOrganizationsView() {
  const t = useTranslations('superadmin')
  const { formatNumber, formatDate } = useFormatters()
  const { organizations } = useSuperadminState()

  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('ALL')
  const [optInFilter, setOptInFilter] = useState('ALL')
  const [trustFilter, setTrustFilter] = useState('ALL')

  const filtered = organizations.filter((org) => {
    if (planFilter !== 'ALL' && org.plan !== planFilter) return false
    if (optInFilter !== 'ALL' && org.participationStatus !== optInFilter) return false
    if (trustFilter === 'TRUSTED' && !org.isTrusted) return false
    if (trustFilter === 'STANDARD' && org.isTrusted) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      const hit =
        org.name.toLowerCase().includes(q) ||
        org.slug.toLowerCase().includes(q) ||
        org.operatingCities.some((c) => c.toLowerCase().includes(q))
      if (!hit) return false
    }
    return true
  })

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('organizations.title')}
        description={t('organizations.subtitle')}
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('organizations.filters.searchPlaceholder')}
            className="ps-9"
          />
        </div>

        <select
          aria-label={t('organizations.filters.plan')}
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('organizations.filters.plan')}: {t('common.all')}</option>
          <option value="STARTER">{t('plans.STARTER')}</option>
          <option value="GROWTH">{t('plans.GROWTH')}</option>
          <option value="ENTERPRISE">{t('plans.ENTERPRISE')}</option>
        </select>

        <select
          aria-label={t('organizations.filters.participation')}
          value={optInFilter}
          onChange={(e) => setOptInFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('organizations.filters.participation')}: {t('common.all')}</option>
          <option value="ACTIVE">{t('participationStatuses.ACTIVE')}</option>
          <option value="PAUSED">{t('participationStatuses.PAUSED')}</option>
          <option value="NOT_ENROLLED">{t('participationStatuses.NOT_ENROLLED')}</option>
          <option value="WITHDRAWN">{t('participationStatuses.WITHDRAWN')}</option>
        </select>

        <select
          aria-label={t('organizations.filters.trust')}
          value={trustFilter}
          onChange={(e) => setTrustFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('organizations.filters.trust')}: {t('common.all')}</option>
          <option value="TRUSTED">{t('organizations.filters.trustedOnly')}</option>
          <option value="STANDARD">{t('organizations.filters.standardOnly')}</option>
        </select>
      </div>

      <DataTableCard>
        <DataTableHead>
          <tr>
            <DataTableHeaderCell>{t('organizations.cols.organization')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('organizations.cols.plan')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('organizations.cols.status')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('organizations.cols.optIn')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('organizations.cols.trust')}</DataTableHeaderCell>
            <DataTableHeaderCell align="end">{t('organizations.cols.listings')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('organizations.cols.created')}</DataTableHeaderCell>
            <DataTableHeaderCell align="end">{t('common.actions')}</DataTableHeaderCell>
          </tr>
        </DataTableHead>
        <DataTableBody>
          {filtered.map((org) => (
            <tr key={org.id} className="text-[13px] transition-colors hover:bg-muted/40">
              <td className="px-4 py-2.5">
                <Link
                  href={`/admin/organizations/${org.id}`}
                  className="font-semibold text-foreground hover:text-primary"
                >
                  {org.name}
                </Link>
                <div className="text-xs text-muted-foreground">
                  {org.operatingCities.join(' · ')}
                </div>
              </td>
              <td className="px-4 py-2.5 whitespace-nowrap text-xs font-medium text-foreground">
                {t(`plans.${org.plan}`)}
              </td>
              <td className="px-4 py-2.5">
                <AdminOrgStatusBadge status={org.status} />
              </td>
              <td className="px-4 py-2.5">
                <AdminParticipationBadge status={org.participationStatus} />
              </td>
              <td className="px-4 py-2.5">
                <AdminTrustBadge isTrusted={org.isTrusted} />
              </td>
              <td className="px-4 py-2.5 text-end tabular-nums text-xs">
                <span className="font-semibold text-foreground">{formatNumber(org.publishedCount)}</span>
                <span className="text-muted-foreground"> / {formatNumber(org.pendingCount)}</span>
              </td>
              <td className="px-4 py-2.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                {formatDate(org.createdAt)}
              </td>
              <td className="px-4 py-2.5 text-end">
                <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                  <Link href={`/admin/organizations/${org.id}`}>{t('common.view')}</Link>
                </Button>
              </td>
            </tr>
          ))}
          {filtered.length === 0 && (
            <tr>
              <td colSpan={8} className="px-4 py-10 text-center text-xs text-muted-foreground">
                {t('common.noResults')}
              </td>
            </tr>
          )}
        </DataTableBody>
      </DataTableCard>
    </div>
  )
}
