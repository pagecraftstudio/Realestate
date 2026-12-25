'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { Search, Star, StarOff, Ban, Archive, RotateCcw } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { badgeStyles } from '@/components/ui/badge'
import {
  AdminModerationBadge,
  AdminTrustBadge,
} from '@/components/modules/superadmin/admin-status-badges'
import { ReasonConfirmDialog } from '@/components/modules/superadmin/reason-confirm-dialog'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { formatMoney } from '@/lib/currency'
import { cn } from '@/lib/utils'
import type { AdminListingItem, AdminModerationStatus } from '@/lib/types-superadmin'

type PendingAction = {
  listing: AdminListingItem
  decision: Extract<AdminModerationStatus, 'SUSPENDED' | 'ARCHIVED' | 'PUBLISHED'>
}

export function AdminListingsView() {
  const t = useTranslations('superadmin')
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const { formatNumber } = useFormatters()
  const { listings, toggleFeatured, decideListing, isMutating } = useSuperadminState()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [featuredFilter, setFeaturedFilter] = useState('ALL')
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)

  const filtered = listings.filter((item) => {
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false
    if (featuredFilter === 'FEATURED' && !item.isFeatured) return false
    if (featuredFilter === 'STANDARD' && item.isFeatured) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      const hit =
        item.unitNumber.toLowerCase().includes(q) ||
        item.projectName.toLowerCase().includes(q) ||
        item.organizationName.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.titleAr.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q)
      if (!hit) return false
    }
    return true
  })

  function handleResetFilters() {
    setSearch('')
    setStatusFilter('ALL')
    setFeaturedFilter('ALL')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('listings.title')}
        description={t('listings.subtitle')}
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
          aria-label={t('listings.cols.status')}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('listings.cols.status')}: {t('common.all')}</option>
          <option value="PUBLISHED">{t('moderationStatuses.PUBLISHED')}</option>
          <option value="PENDING_REVIEW">{t('moderationStatuses.PENDING_REVIEW')}</option>
          <option value="RESUBMISSION_REQUIRED">{t('moderationStatuses.RESUBMISSION_REQUIRED')}</option>
          <option value="APPEALED">{t('moderationStatuses.APPEALED')}</option>
          <option value="SUSPENDED">{t('moderationStatuses.SUSPENDED')}</option>
          <option value="ARCHIVED">{t('moderationStatuses.ARCHIVED')}</option>
          <option value="REJECTED">{t('moderationStatuses.REJECTED')}</option>
        </select>

        <select
          aria-label={t('listings.cols.featured')}
          value={featuredFilter}
          onChange={(e) => setFeaturedFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('listings.cols.featured')}: {t('common.all')}</option>
          <option value="FEATURED">{t('listings.featuredBadge')}</option>
          <option value="STANDARD">{t('organizations.filters.standardOnly')}</option>
        </select>

        {(search || statusFilter !== 'ALL' || featuredFilter !== 'ALL') && (
          <Button type="button" variant="ghost" size="sm" onClick={handleResetFilters}>
            {t('common.resetFilters')}
          </Button>
        )}
      </div>

      <DataTableCard>
        <DataTableHead>
          <tr>
            <DataTableHeaderCell>{t('listings.cols.listing')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('listings.cols.organization')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('listings.cols.price')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('listings.cols.status')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('listings.cols.featured')}</DataTableHeaderCell>
            <DataTableHeaderCell align="end">{t('listings.cols.performance')}</DataTableHeaderCell>
            <DataTableHeaderCell align="end">{t('common.actions')}</DataTableHeaderCell>
          </tr>
        </DataTableHead>
        <DataTableBody>
          {filtered.map((item) => {
            const isPublished = item.status === 'PUBLISHED'
            const isSuspendedOrArchived = item.status === 'SUSPENDED' || item.status === 'ARCHIVED'
            return (
              <tr key={item.id} className="text-[13px] transition-colors hover:bg-muted/40">
                <td className="px-4 py-2.5">
                  <Link
                    href={`/admin/moderation/${item.id}`}
                    className="font-semibold text-foreground hover:text-primary"
                  >
                    {item.unitNumber} · {item.projectName}
                  </Link>
                  <div className="text-xs text-muted-foreground max-w-xs truncate">
                    {locale === 'ar' ? item.titleAr : item.titleEn}
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  <Link
                    href={`/admin/organizations/${item.organizationId}`}
                    className="text-xs font-medium text-foreground hover:text-primary"
                  >
                    {item.organizationName}
                  </Link>
                  <div className="mt-1">
                    <AdminTrustBadge isTrusted={item.organizationTrusted} />
                  </div>
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-xs font-medium tabular-nums">
                  {formatMoney(item.price, item.currency, { locale })}
                </td>
                <td className="px-4 py-2.5">
                  <AdminModerationBadge status={item.status} />
                </td>
                <td className="px-4 py-2.5">
                  {item.isFeatured ? (
                    <span
                      className={cn(
                        badgeStyles({ tone: 'neutral' }),
                        'border-accent/45 bg-secondary text-secondary-foreground dark:border-accent/40 dark:bg-accent/15 dark:text-accent font-semibold',
                      )}
                    >
                      <Star className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{t('listings.featuredBadge')}</span>
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">{t('common.none')}</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-end whitespace-nowrap text-xs tabular-nums">
                  <span className="font-semibold text-foreground">{formatNumber(item.viewsCount)}</span>
                  <span className="text-muted-foreground"> / {formatNumber(item.inquiriesCount)}</span>
                </td>
                <td className="px-4 py-2.5 text-end">
                  <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                    {isPublished && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant={item.isFeatured ? 'outline' : 'secondary'}
                          className="h-7 px-2 text-xs"
                          disabled={isMutating}
                          onClick={() =>
                            toggleFeatured({
                              listingId: item.id,
                              featured: !item.isFeatured,
                              slot: item.isFeatured ? undefined : 'SEARCH_TOP',
                            })
                          }
                        >
                          {item.isFeatured ? (
                            <StarOff className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Star className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{item.isFeatured ? t('listings.unfeature') : t('listings.feature')}</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10"
                          onClick={() => setPendingAction({ listing: item, decision: 'SUSPENDED' })}
                        >
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('listings.suspend')}</span>
                        </Button>
                      </>
                    )}
                    {isSuspendedOrArchived && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        onClick={() => setPendingAction({ listing: item, decision: 'PUBLISHED' })}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('listings.restore')}</span>
                      </Button>
                    )}
                    {item.status !== 'ARCHIVED' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => setPendingAction({ listing: item, decision: 'ARCHIVED' })}
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('listings.archive')}</span>
                      </Button>
                    )}
                  </div>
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

      {pendingAction && (
        <ReasonConfirmDialog
          open={!!pendingAction}
          onOpenChange={(open) => !open && setPendingAction(null)}
          title={
            pendingAction.decision === 'SUSPENDED'
              ? t('moderation.actions.suspendConfirmTitle')
              : pendingAction.decision === 'ARCHIVED'
                ? t('listings.archiveConfirmTitle')
                : t('moderation.actions.approveConfirmTitle')
          }
          description={
            pendingAction.decision === 'SUSPENDED'
              ? t('moderation.actions.suspendConfirmDesc')
              : pendingAction.decision === 'ARCHIVED'
                ? t('listings.archiveConfirmDesc')
                : t('moderation.actions.approveConfirmDesc')
          }
          confirmLabel={
            pendingAction.decision === 'SUSPENDED'
              ? t('listings.suspend')
              : pendingAction.decision === 'ARCHIVED'
                ? t('listings.archive')
                : t('listings.restore')
          }
          destructive={pendingAction.decision === 'SUSPENDED' || pendingAction.decision === 'ARCHIVED'}
          loading={isMutating}
          onConfirm={(reason) =>
            decideListing({
              listingId: pendingAction.listing.id,
              decision: pendingAction.decision,
              reason,
            })
          }
        />
      )}
    </div>
  )
}
