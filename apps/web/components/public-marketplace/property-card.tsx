'use client'

import { PreviewOnly } from '@/components/shared/preview-only'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { BedDouble, Bath, Maximize2, MapPin, ShieldCheck, Star } from 'lucide-react'
import { FavoriteButton } from '@/components/modules/customer/favorite-button'
import { badgeStyles } from '@/components/ui/badge'
import { formatMoney } from '@/lib/currency'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { cn } from '@/lib/utils'
import type { Locale } from '@/i18n/config'
import type { PublicListing } from '@/lib/types-public-marketplace'

interface PropertyCardProps {
  listing: PublicListing
  locale: Locale
  organizationName?: string
  organizationTrusted?: boolean
  layout?: 'grid' | 'list'
}

export function PropertyCard({
  listing,
  locale,
  organizationName,
  organizationTrusted = false,
  layout = 'grid',
}: PropertyCardProps) {
  const t = useTranslations('marketplace')
  const { formatArea, formatNumber } = useFormatters()

  const title = locale === 'ar' ? listing.titleAr : listing.titleEn
  const city = locale === 'ar' ? listing.cityAr : listing.city
  const district = locale === 'ar' ? listing.districtAr : listing.district
  const href = `/${locale}/marketplace/properties/${listing.slug}`
  const coverImage = listing.images[0]

  const favoritePayload = {
    unitId: listing.id,
    slug: listing.slug,
    projectId: listing.projectSlug ?? '',
    title,
    projectName: organizationName ?? district,
    propertyType: listing.propertyType,
    price: listing.price,
    currency: listing.currency,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    area: listing.areaSqm,
    coverImageUrl: coverImage,
  }

  const isList = layout === 'list'

  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:border-primary/40 hover:shadow-md',
        isList ? 'flex flex-col sm:flex-row' : 'flex flex-col',
      )}
    >
      {/* Image */}
      <Link
        href={href}
        className={cn(
          'relative block overflow-hidden bg-muted shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          isList ? 'aspect-[4/3] sm:aspect-auto sm:w-72 md:w-80' : 'aspect-[4/3] w-full',
        )}
      >
        {coverImage ? (
          <img
            src={coverImage}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            {t('types.' + listing.propertyType)}
          </div>
        )}

        {/* Top-start status labels */}
        <div className="absolute start-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className={cn(badgeStyles({ tone: 'neutral' }), 'border-transparent bg-brand-indigo/85 text-brand-ivory backdrop-blur-sm text-[11px]')}>
            {listing.transactionType === 'RENT' ? t('badges.forRent') : t('badges.forSale')}
          </span>
          {listing.isFeatured && (
            <span className={cn(badgeStyles({ tone: 'neutral' }), 'border-accent/40 bg-brand-champagne text-brand-indigo font-semibold text-[11px]')}>
              <Star className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{t('badges.featured')}</span>
            </span>
          )}
        </div>

        <div className="absolute end-3 top-3">
          <PreviewOnly notice={false}><FavoriteButton property={favoritePayload} /></PreviewOnly>
        </div>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 gap-3">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <p className="text-lg font-bold tracking-tight text-foreground tabular-nums">
              {formatMoney(listing.price, listing.currency, { locale })}
            </p>
            <span className="shrink-0 rounded-sm border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {t(`types.${listing.propertyType}`)}
            </span>
          </div>

          <Link
            href={href}
            className="block text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-2 focus-visible:outline-none focus-visible:underline"
          >
            {title}
          </Link>

          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {[district, city].filter(Boolean).join(', ')}
            </span>
          </p>
        </div>

        <div className="space-y-3 pt-2 border-t border-border">
          {/* Specs Row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground tabular-nums">
            {listing.bedrooms > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <BedDouble className="h-3.5 w-3.5 text-foreground/70" aria-hidden="true" />
                <span>{t('specs.bedrooms', { count: formatNumber(listing.bedrooms) })}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Bath className="h-3.5 w-3.5 text-foreground/70" aria-hidden="true" />
              <span>{t('specs.bathrooms', { count: formatNumber(listing.bathrooms) })}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Maximize2 className="h-3.5 w-3.5 text-foreground/70" aria-hidden="true" />
              <span>{formatArea(listing.areaSqm)}</span>
            </span>
          </div>

          {/* Organization Row */}
          {organizationName && (
            <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span className="truncate font-medium text-foreground/80">{organizationName}</span>
              {organizationTrusted && (
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('badges.trusted')}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
