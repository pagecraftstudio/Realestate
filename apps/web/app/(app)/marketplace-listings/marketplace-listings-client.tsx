'use client'

import { PreviewOnly } from '@/components/shared/preview-only'
import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  Search,
  Store,
  Eye,
  SlidersHorizontal,
  ExternalLink,
  AlertCircle,
  Building2,
  TrendingUp,
  MessageSquare,
  ShieldCheck,
  Send,
  XCircle,
} from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { ListingStatusBadge } from '@/components/modules/marketplace/listing-status-badge'
import { PublicUnitPreviewDialog } from '@/components/modules/marketplace/public-unit-preview-dialog'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import {
  useMarketplaceParticipation,
  useMarketplaceListings,
} from '@/lib/hooks/use-marketplace-publishing'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Unit } from '@/lib/types-20b'
import type {
  ListingModerationStatus,
  MarketplaceListingSummary,
} from '@/lib/types-publishing'

type FilterTab = 'all' | 'published' | 'pending' | 'actionRequired' | 'draft' | 'archived'

function MarketplaceListingsClientScreen() {
  const t = useTranslations('publishing')
  const tCommon = useTranslations('common')
  const tUnits = useTranslations('units')
  const searchParams = useSearchParams()
  const initialSearch = searchParams.get('search') ?? ''

  const { formatAmount, formatArea, formatNumber, formatDate } = useFormatters()
  const { profile } = useMarketplaceParticipation()
  const { allListings, updateListingStatus } = useMarketplaceListings()

  const [activeTab, setActiveTab] = useState<FilterTab>('all')
  const [searchQuery, setSearchQuery] = useState(initialSearch)
  const [previewUnit, setPreviewUnit] = useState<MarketplaceListingSummary | null>(null)
  const [unpublishUnit, setUnpublishUnit] = useState<MarketplaceListingSummary | null>(null)

  // Tab Filtering logic
  const filteredListings = allListings.filter((item) => {
    // 1. Tab filter
    if (activeTab === 'published' && item.status !== 'PUBLISHED') return false
    if (activeTab === 'pending' && item.status !== 'PENDING_REVIEW') return false
    if (
      activeTab === 'actionRequired' &&
      item.status !== 'RESUBMISSION_REQUIRED' &&
      item.status !== 'REJECTED' &&
      item.status !== 'SUSPENDED'
    ) {
      return false
    }
    if (activeTab === 'draft' && item.status !== 'DRAFT') return false
    if (activeTab === 'archived' && item.status !== 'ARCHIVED') return false

    // 2. Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      const matchUnit = item.unitNumber.toLowerCase().includes(q)
      const matchProject = item.projectName.toLowerCase().includes(q)
      const matchType = item.propertyType.toLowerCase().includes(q)
      if (!matchUnit && !matchProject && !matchType) return false
    }

    return true
  })

  // Count tallies for badges
  const counts = {
    all: allListings.length,
    published: allListings.filter((l) => l.status === 'PUBLISHED').length,
    pending: allListings.filter((l) => l.status === 'PENDING_REVIEW').length,
    actionRequired: allListings.filter(
      (l) =>
        l.status === 'RESUBMISSION_REQUIRED' ||
        l.status === 'REJECTED' ||
        l.status === 'SUSPENDED',
    ).length,
    draft: allListings.filter((l) => l.status === 'DRAFT').length,
    archived: allListings.filter((l) => l.status === 'ARCHIVED').length,
  }

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: 'all', label: t('tabs.all'), count: counts.all },
    { key: 'published', label: t('tabs.published'), count: counts.published },
    { key: 'pending', label: t('tabs.pending'), count: counts.pending },
    { key: 'actionRequired', label: t('tabs.actionRequired'), count: counts.actionRequired },
    { key: 'draft', label: t('tabs.draft'), count: counts.draft },
    { key: 'archived', label: t('tabs.archived'), count: counts.archived },
  ]

  const isEnrolled = profile.participationStatus === 'ACTIVE'

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('listingsTitle')}
        description={t('listingsSubtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
              <Link href="/settings?tab=marketplace">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                {t('marketplaceTab')}
              </Link>
            </Button>
            <Button asChild size="sm" className="gap-1.5 text-xs">
              <Link href="/units">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                {tUnits('title')}
              </Link>
            </Button>
          </div>
        }
      />

      {/* Participation inactive notice */}
      {!isEnrolled && (
        <div className="flex items-start gap-3 rounded-lg border border-warning/35 bg-warning/10 p-4 text-xs text-foreground">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-warning">
              Marketplace Participation Status: {t(`participation.${profile.participationStatus}`)}
            </p>
            <p className="text-muted-foreground">
              {t(`participationDescriptions.${profile.participationStatus}`)} Listings will not appear on public searches until participation is activated.
            </p>
            <Link
              href="/settings?tab=marketplace"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline pt-0.5"
            >
              Manage in Settings <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="space-y-4">
        <div
          role="tablist"
          className="flex flex-wrap gap-1 border-b border-border"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-primary text-foreground font-semibold'
                    : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[10px] tabular-nums',
                    active
                      ? 'bg-primary/15 text-primary font-semibold'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {formatNumber(tab.count)}
                </span>
              </button>
            )
          })}
        </div>

        {/* Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search by unit number, project, or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background ps-9 pe-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="text-xs text-muted-foreground tabular-nums">
            Showing {formatNumber(filteredListings.length)} of {formatNumber(allListings.length)} listings
          </div>
        </div>
      </div>

      {/* Listings Data Table */}
      {filteredListings.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-16 text-center space-y-3">
          <Store className="mx-auto h-8 w-8 text-muted-foreground/60" />
          <h3 className="text-sm font-semibold text-foreground">{t('noListings')}</h3>
          <p className="mx-auto max-w-sm text-xs text-muted-foreground">
            {t('noListingsDesc')}
          </p>
          <Button asChild size="sm" variant="outline" className="mt-2 text-xs">
            <Link href="/units">Select Units to Publish</Link>
          </Button>
        </div>
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('cols.unit')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.price')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.status')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.feedback')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('cols.actions')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {filteredListings.map((item) => {
              const coverUrl =
                item.coverImageUrl ||
                'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80'

              return (
                <tr key={item.id} className="transition-colors hover:bg-muted/40">
                  {/* Unit & Project */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-16 flex-shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={coverUrl}
                          alt={item.unitNumber}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <Link
                          href={`/units/${item.unitId}`}
                          className="text-xs font-semibold text-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                        >
                          <span>Unit {item.unitNumber}</span>
                          <span className="text-muted-foreground font-normal">
                            ({item.propertyType})
                          </span>
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {item.projectName}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {formatNumber(item.bedrooms)} bed • {formatNumber(item.bathrooms)} bath • {formatArea(item.area)}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Price */}
                  <td className="px-4 py-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-foreground tabular-nums">
                        {formatAmount(item.price)} {item.currency}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Verified Price
                      </p>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3">
                    <ListingStatusBadge status={item.status} showDot />
                  </td>

                  {/* Moderation Feedback or Public Metrics */}
                  <td className="px-4 py-3 text-xs">
                    {item.status === 'PUBLISHED' ? (
                      <div className="flex items-center gap-3 text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1 text-[11px]">
                          <TrendingUp className="h-3 w-3 text-success" />
                          {formatNumber(item.viewsCount)} views
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px]">
                          <MessageSquare className="h-3 w-3 text-primary" />
                          {formatNumber(item.inquiriesCount)} inquiries
                        </span>
                      </div>
                    ) : item.status === 'PENDING_REVIEW' ? (
                      <span className="text-[11px] text-info">
                        Under review by MALAKY Studio
                      </span>
                    ) : item.moderationFeedback?.notes ? (
                      <div className="max-w-xs space-y-0.5">
                        <p className="text-[11px] text-destructive truncate font-medium">
                          {item.moderationFeedback.notes}
                        </p>
                        {item.moderationFeedback.moderatedAt && (
                          <p className="text-[10px] text-muted-foreground">
                            {formatDate(item.moderationFeedback.moderatedAt)}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">—</span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-end">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPreviewUnit(item)}
                        className="h-8 w-8 p-0"
                        title={t('openPreview')}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span className="sr-only">{t('openPreview')}</span>
                      </Button>

                      {item.status === 'PUBLISHED' && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setUnpublishUnit(item)}
                          className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                          title={t('unpublish')}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span className="sr-only">{t('unpublish')}</span>
                        </Button>
                      )}

                      {(item.status === 'DRAFT' || item.status === 'RESUBMISSION_REQUIRED') && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            const newStatus: ListingModerationStatus =
                              profile.trustStatus === 'TRUSTED' ? 'PUBLISHED' : 'PENDING_REVIEW'
                            await updateListingStatus({ unitId: item.unitId, status: newStatus })
                          }}
                          className="h-8 w-8 p-0 text-primary hover:bg-primary/10"
                          title={profile.trustStatus === 'TRUSTED' ? t('publishDirectly') : t('submitForReview')}
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span className="sr-only">Submit</span>
                        </Button>
                      )}

                      <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                        <Link href={`/units/${item.unitId}`}>
                          {t('viewUnit')}
                        </Link>
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </DataTableBody>
        </DataTableCard>
      )}

      {/* Preview Dialog */}
      {previewUnit && (
        <PublicUnitPreviewDialog
          open={!!previewUnit}
          onOpenChange={(open) => !open && setPreviewUnit(null)}
          unit={{
            id: previewUnit.unitId,
            unitNumber: previewUnit.unitNumber,
            unitType: previewUnit.propertyType as Unit['unitType'],
            bedrooms: previewUnit.bedrooms,
            bathrooms: previewUnit.bathrooms,
            builtUpArea: String(previewUnit.area),
            price: String(previewUnit.price),
            project: { id: previewUnit.projectId, name: previewUnit.projectName },
          }}
          coverImageUrl={previewUnit.coverImageUrl}
        />
      )}

      {/* Unpublish Confirm Dialog */}
      {unpublishUnit && (
        <ConfirmDialog
          open={!!unpublishUnit}
          onOpenChange={(open) => !open && setUnpublishUnit(null)}
          title={t('unpublishConfirmTitle')}
          description={t('unpublishConfirmDesc')}
          confirmLabel={t('unpublish')}
          cancelLabel={tCommon('cancel')}
          danger={true}
          onConfirm={async () => {
            await updateListingStatus({ unitId: unpublishUnit.unitId, status: 'DRAFT' })
            setUnpublishUnit(null)
          }}
        />
      )}
    </div>
  )
}

export function MarketplaceListingsClient() {
  return (
    <PreviewOnly>
      <MarketplaceListingsClientScreen />
    </PreviewOnly>
  )
}
