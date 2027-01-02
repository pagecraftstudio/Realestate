import { PreviewOnly } from '@/components/shared/preview-only'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import {
  MapPin,
  BedDouble,
  Bath,
  Maximize2,
  Car,
  ShieldCheck,
  Building2,
  Check,
  ArrowLeft,
  Calendar,
} from 'lucide-react'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import { buildPublicMetadata, buildPublicUrl, serializeJsonLd } from '@/lib/seo'
import { loadMarketplace } from '@/lib/marketplace-server'
import { formatMoney } from '@/lib/currency'
import { formatArea, formatNumber } from '@/lib/utils'
import { PropertyGallery } from '@/components/public-marketplace/property-gallery'
import { PropertyCard } from '@/components/public-marketplace/property-card'
import { InquiryViewingPanel } from '@/components/public-marketplace/inquiry-viewing-panel'
import { PropertyShareButton } from '@/components/public-marketplace/property-share-button'
import { FavoriteButton } from '@/components/modules/customer/favorite-button'
import { badgeStyles } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { locale: string; slug: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { getListingBySlug } = await loadMarketplace()
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const listing = getListingBySlug(params.slug)
  const tBrand = await getTranslations({ locale, namespace: 'marketingSite' })
  if (!listing) {
    const t = await getTranslations({ locale, namespace: 'marketplace.meta' })
    return { title: t('propertyNotFound'), robots: { index: false, follow: false } }
  }
  return buildPublicMetadata({
    locale,
    path: `marketplace/properties/${listing.slug}`,
    title: locale === 'ar' ? listing.titleAr : listing.titleEn,
    description: locale === 'ar' ? listing.descriptionAr : listing.descriptionEn,
    image: listing.images[0],
    brandName: tBrand('brandWordmark'),
  })
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const { getListingBySlug, getOrganizationBySlug, getProjectBySlug, getSimilarListings } = await loadMarketplace()
  if (!isSupportedLocale(params.locale)) notFound()
  const locale = params.locale as Locale
  const listing = getListingBySlug(params.slug)
  if (!listing) notFound()

  const t = await getTranslations({ locale, namespace: 'marketplace' })
  const org = getOrganizationBySlug(listing.organizationSlug)
  const project = listing.projectSlug ? getProjectBySlug(listing.projectSlug) : undefined
  const similar = getSimilarListings(listing, 3)

  const title = locale === 'ar' ? listing.titleAr : listing.titleEn
  const description = locale === 'ar' ? listing.descriptionAr : listing.descriptionEn
  const city = locale === 'ar' ? listing.cityAr : listing.city
  const district = locale === 'ar' ? listing.districtAr : listing.district
  const finishing = locale === 'ar' ? listing.finishingAr : listing.finishingEn
  const handover = locale === 'ar' ? listing.handoverAr : listing.handoverEn
  const amenities = locale === 'ar' ? listing.amenitiesAr : listing.amenitiesEn
  const orgName = org ? (locale === 'ar' ? org.nameAr : org.nameEn) : ''
  const pricePerSqm = listing.areaSqm > 0 ? Math.round(listing.price / listing.areaSqm) : 0

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: title,
    description,
    url: buildPublicUrl(locale, `marketplace/properties/${listing.slug}`),
    image: listing.images,
    offers: {
      '@type': 'Offer',
      price: listing.price,
      priceCurrency: listing.currency,
      availability: 'https://schema.org/InStock',
    },
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      {/* Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${locale}/marketplace/search`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          <span>{t('actions.backToSearch')}</span>
        </Link>
        <div className="flex items-center gap-2">
          <PropertyShareButton />
          <PreviewOnly notice={false}><FavoriteButton
            variant="badge"
            property={{
              unitId: listing.id,
              slug: listing.slug,
              projectId: listing.projectSlug ?? '',
              title,
              projectName: orgName || district,
              propertyType: listing.propertyType,
              price: listing.price,
              currency: listing.currency,
              bedrooms: listing.bedrooms,
              bathrooms: listing.bathrooms,
              area: listing.areaSqm,
              coverImageUrl: listing.images[0],
            }}
          /></PreviewOnly>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-8">
          <PropertyGallery images={listing.images} title={title} />

          {/* Header Summary */}
          <div className="space-y-4 border-b border-border pb-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn(badgeStyles({ tone: 'neutral' }), 'bg-brand-indigo text-brand-ivory border-transparent')}>
                {listing.transactionType === 'RENT' ? t('badges.forRent') : t('badges.forSale')}
              </span>
              <span className={cn(badgeStyles({ tone: 'neutral' }), 'border-border bg-muted text-foreground')}>
                {t(`types.${listing.propertyType}`)}
              </span>
              {org?.isTrusted && (
                <span className={cn(badgeStyles({ tone: 'neutral' }), 'border-accent/45 bg-secondary text-secondary-foreground font-semibold')}>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('badges.trusted')}</span>
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {title}
                </h1>
                <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                  <span>{[district, city].filter(Boolean).join(', ')}</span>
                </p>
              </div>
              <div className="sm:text-end shrink-0">
                <p className="text-2xl font-bold text-primary tabular-nums sm:text-3xl">
                  {formatMoney(listing.price, listing.currency, { locale })}
                </p>
                {pricePerSqm > 0 && (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {t('specs.pricePerSqm')}: {formatMoney(pricePerSqm, listing.currency, { locale })}
                  </p>
                )}
              </div>
            </div>

            {/* Key Specs Grid */}
            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
              {listing.bedrooms > 0 && (
                <div className="rounded-lg border border-border bg-surface p-3 flex items-center gap-2.5">
                  <BedDouble className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold text-foreground tabular-nums">
                    {t('specs.bedrooms', { count: formatNumber(listing.bedrooms, { locale }) })}
                  </span>
                </div>
              )}
              <div className="rounded-lg border border-border bg-surface p-3 flex items-center gap-2.5">
                <Bath className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {t('specs.bathrooms', { count: formatNumber(listing.bathrooms, { locale }) })}
                </span>
              </div>
              <div className="rounded-lg border border-border bg-surface p-3 flex items-center gap-2.5">
                <Maximize2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {formatArea(listing.areaSqm, { locale })}
                </span>
              </div>
              <div className="rounded-lg border border-border bg-surface p-3 flex items-center gap-2.5">
                <Car className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {t('specs.parking', { count: formatNumber(listing.parkingSpaces, { locale }) })}
                </span>
              </div>
            </div>
          </div>

          {/* Overview Description */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-foreground">{t('sections.overview')}</h2>
            {description && <p className="text-sm leading-7 text-muted-foreground">{description}</p>}
            <dl className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-surface p-4">
                <dt className="text-xs text-muted-foreground">{t('specs.finishing')}</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">{finishing}</dd>
              </div>
              {handover && (
              <div className="rounded-lg border border-border bg-surface p-4">
                <dt className="text-xs text-muted-foreground">{t('specs.handover')}</dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{handover}</span>
                </dd>
              </div>
              )}
            </dl>
          </section>

          {/* Amenities */}
          {amenities.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">{t('sections.amenities')}</h2>
              <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                {amenities.map((amenity) => (
                  <li
                    key={amenity}
                    className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs font-medium text-foreground"
                  >
                    <Check className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                    <span>{amenity}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Project Link Card */}
          {project && (
            <section className="rounded-xl border border-border bg-card p-5 flex flex-col gap-4 sm:flex-row sm:items-center">
              <img
                src={project.coverImage}
                alt={locale === 'ar' ? project.nameAr : project.nameEn}
                className="h-24 w-full rounded-lg object-cover sm:w-36 shrink-0"
              />
              <div className="flex-1 space-y-1">
                <p className="text-xs text-muted-foreground">{t('sections.projectOverview')}</p>
                <h3 className="text-base font-bold text-foreground">
                  {locale === 'ar' ? project.nameAr : project.nameEn}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {locale === 'ar' ? project.summaryAr : project.summaryEn}
                </p>
              </div>
              <Link
                href={`/${locale}/marketplace/projects/${project.slug}`}
                className="inline-flex shrink-0 items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted"
              >
                {t('sections.viewProject')}
              </Link>
            </section>
          )}
        </div>

        {/* Sticky Sidebar: Inquiry + Public Org Card */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <PreviewOnly><InquiryViewingPanel subjectTitle={title} /></PreviewOnly>

          {org && (
            <div className="rounded-xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-[11px] text-muted-foreground">{t('sections.publishedBy')}</p>
                  <h3 className="text-sm font-bold text-foreground">{orgName}</h3>
                </div>
                {org.isTrusted ? (
                  <ShieldCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <Building2 className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {locale === 'ar' ? org.taglineAr : org.taglineEn}
              </p>
              <Link
                href={`/${locale}/marketplace/organizations/${org.slug}`}
                className="inline-flex w-full items-center justify-center rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-muted"
              >
                {t('sections.viewProfile')}
              </Link>
            </div>
          )}
        </aside>
      </div>

      {/* Similar Properties */}
      {similar.length > 0 && (
        <section className="space-y-6 border-t border-border pt-10">
          <h2 className="text-xl font-bold text-foreground">{t('sections.similarListings')}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => {
              const itemOrg = getOrganizationBySlug(item.organizationSlug)
              return (
                <PropertyCard
                  key={item.id}
                  listing={item}
                  locale={locale}
                  organizationName={itemOrg ? (locale === 'ar' ? itemOrg.nameAr : itemOrg.nameEn) : undefined}
                  organizationTrusted={itemOrg?.isTrusted}
                />
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
