'use client'

import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowUp, ArrowDown, StarOff, Plus } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { badgeStyles } from '@/components/ui/badge'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { cn } from '@/lib/utils'

export function AdminFeaturedView() {
  const t = useTranslations('superadmin')
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const { formatNumber, formatDate } = useFormatters()
  const { listings, reorderFeatured, toggleFeatured, isMutating } = useSuperadminState()

  const featured = listings
    .filter((l) => l.isFeatured)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('featured.title')}
        description={t('featured.subtitle')}
        actions={
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/listings">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('featured.addFromListings')}</span>
            </Link>
          </Button>
        }
      />

      <DataTableCard>
        <DataTableHead>
          <tr>
            <DataTableHeaderCell>{t('featured.cols.order')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('featured.cols.listing')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('featured.cols.slot')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('featured.cols.window')}</DataTableHeaderCell>
            <DataTableHeaderCell align="end">{t('common.actions')}</DataTableHeaderCell>
          </tr>
        </DataTableHead>
        <DataTableBody>
          {featured.map((item, idx) => (
            <tr key={item.id} className="text-[13px] transition-colors hover:bg-muted/40">
              <td className="px-4 py-3 whitespace-nowrap font-semibold tabular-nums text-foreground">
                #{formatNumber(item.featuredOrder ?? idx + 1)}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`/admin/moderation/${item.id}`}
                  className="font-semibold text-foreground hover:text-primary"
                >
                  {item.unitNumber} · {item.projectName}
                </Link>
                <div className="text-xs text-muted-foreground">
                  {locale === 'ar' ? item.titleAr : item.titleEn}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {item.organizationName} · {item.city}
                </div>
              </td>
              <td className="px-4 py-3">
                <span
                  className={cn(
                    badgeStyles({ tone: 'neutral' }),
                    item.featuredSlot === 'HOMEPAGE_HERO'
                      ? 'border-accent/45 bg-secondary text-secondary-foreground dark:border-accent/40 dark:bg-accent/15 dark:text-accent font-semibold'
                      : 'border-border bg-muted text-foreground',
                  )}
                >
                  {item.featuredSlot ? t(`featured.slots.${item.featuredSlot}`) : t('common.none')}
                </span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                {item.featuredFrom ? formatDate(item.featuredFrom) : '—'}
                {' → '}
                {item.featuredTo ? formatDate(item.featuredTo) : '—'}
              </td>
              <td className="px-4 py-3 text-end">
                <div className="inline-flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0"
                    disabled={idx === 0 || isMutating}
                    aria-label={t('featured.moveUp')}
                    title={t('featured.moveUp')}
                    onClick={() => reorderFeatured(item.id, 'up')}
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0"
                    disabled={idx === featured.length - 1 || isMutating}
                    aria-label={t('featured.moveDown')}
                    title={t('featured.moveDown')}
                    onClick={() => reorderFeatured(item.id, 'down')}
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10"
                    disabled={isMutating}
                    onClick={() => toggleFeatured({ listingId: item.id, featured: false })}
                  >
                    <StarOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('featured.remove')}</span>
                  </Button>
                </div>
              </td>
            </tr>
          ))}
          {featured.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-xs text-muted-foreground">
                <p className="mb-3">{t('featured.empty')}</p>
                <Button asChild size="sm" variant="outline">
                  <Link href="/admin/listings">{t('featured.addFromListings')}</Link>
                </Button>
              </td>
            </tr>
          )}
        </DataTableBody>
      </DataTableCard>
    </div>
  )
}
