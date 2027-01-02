import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Search, ArrowRight, MapPin, ShieldCheck, Building2, Calendar } from 'lucide-react'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import { buildPublicMetadata, buildPublicUrl, serializeJsonLd } from '@/lib/seo'
import { loadMarketplace } from '@/lib/marketplace-server'
import { PropertyCard } from '@/components/public-marketplace/property-card'
import { Alert } from '@/components/ui/alert'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { locale: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketplace.meta' })
  const tBrand = await getTranslations({ locale, namespace: 'marketingSite' })
  return buildPublicMetadata({
    locale,
    path: 'marketplace',
    title: t('homeTitle'),
    description: t('homeDescription'),
    brandName: tBrand('brandWordmark'),
  })
}

export default async function MarketplaceHomePage({ params }: PageProps) {
  const { getAvailableCities, getFeaturedListings, getFeaturedProjects, getOrganizationBySlug, getPublishedListings } = await loadMarketplace()
  if (!isSupportedLocale(params.locale)) notFound()
  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketplace' })

  const featuredListings = getFeaturedListings()
  const featuredProjects = getFeaturedProjects()
  const recentListings = [...getPublishedListings()]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 6)
  const cities = getAvailableCities()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('meta.homeTitle'),
    url: buildPublicUrl(locale, 'marketplace'),
    numberOfItems: featuredListings.length,
    itemListElement: featuredListings.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: buildPublicUrl(locale, `marketplace/properties/${item.slug}`),
      name: locale === 'ar' ? item.titleAr : item.titleEn,
    })),
  }

  return (
    <div className="space-y-16 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      {/* Hero with Prominent Property Search */}
      <section className="relative overflow-hidden bg-brand-indigo text-brand-ivory">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, hsl(31 42% 86%) 1px, transparent 1px), linear-gradient(to bottom, hsl(31 42% 86%) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-champagne">
              {t('hero.eyebrow')}
            </p>
            <h1 className="text-balance text-3xl font-bold leading-[1.15] tracking-tight sm:text-5xl">
              {t('hero.title')}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-brand-ivory/80 sm:text-lg">
              {t('hero.subtitle')}
            </p>
          </div>

          <form
            action={`/${locale}/marketplace/search`}
            method="GET"
            className="mt-8 flex max-w-3xl flex-col gap-2 rounded-xl border border-white/15 bg-surface p-2 text-foreground shadow-2xl sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                name="q"
                type="search"
                placeholder={t('hero.searchPlaceholder')}
                className="h-11 w-full rounded-lg bg-transparent ps-9 pe-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <select
              name="transaction"
              aria-label={t('filters.transaction')}
              defaultValue="ALL"
              className="h-11 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="ALL">{t('filters.allTransactions')}</option>
              <option value="BUY">{t('filters.buy')}</option>
              <option value="RENT">{t('filters.rent')}</option>
            </select>
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t('hero.searchCta')}
            </button>
          </form>

          {/* Quick Type Links */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {(['APARTMENT', 'VILLA', 'TOWNHOUSE', 'PENTHOUSE', 'OFFICE'] as const).map((type) => (
              <Link
                key={type}
                href={`/${locale}/marketplace/search?type=${type}`}
                className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-brand-ivory backdrop-blur-sm transition hover:bg-white/20"
              >
                {t(`types.${type}`)}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {recentListings.length === 0 && (
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <Alert tone="info">{t('noListings')}</Alert>
        </div>
      )}

      {/* Featured Listings */}
      {featuredListings.length > 0 && (
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              {t('sections.featuredListings')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('sections.featuredListingsSub')}</p>
          </div>
          <Link
            href={`/${locale}/marketplace/search`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <span>{t('sections.viewAll')}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredListings.map((item) => {
            const org = getOrganizationBySlug(item.organizationSlug)
            return (
              <PropertyCard
                key={item.id}
                listing={item}
                locale={locale}
                organizationName={org ? (locale === 'ar' ? org.nameAr : org.nameEn) : undefined}
                organizationTrusted={org?.isTrusted}
              />
            )
          })}
        </div>
      </section>
      )}

      {/* Explore by City */}
      {cities.length > 0 && (
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          {t('sections.popularCities')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {cities.map((c) => (
            <Link
              key={c.value}
              href={`/${locale}/marketplace/search?city=${encodeURIComponent(c.value)}`}
              className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 transition hover:border-primary/40 hover:shadow-sm"
            >
              <MapPin className="h-4 w-4 text-primary mb-3" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-foreground group-hover:text-primary">
                  {locale === 'ar' ? c.labelAr : c.value}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t('filters.resultsCount', { count: c.count })}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      )}

      {/* Featured Developments */}
      {featuredProjects.length > 0 && (
      <section className="bg-muted/40 py-14">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              {t('sections.featuredProjects')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('sections.featuredProjectsSub')}</p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {featuredProjects.map((project) => {
              const org = getOrganizationBySlug(project.organizationSlug)
              const name = locale === 'ar' ? project.nameAr : project.nameEn
              const summary = locale === 'ar' ? project.summaryAr : project.summaryEn
              const loc = `${locale === 'ar' ? project.districtAr : project.district}, ${locale === 'ar' ? project.cityAr : project.city}`
              return (
                <Link
                  key={project.slug}
                  href={`/${locale}/marketplace/projects/${project.slug}`}
                  className="group overflow-hidden rounded-xl border border-border bg-card transition hover:border-primary/40 hover:shadow-md flex flex-col"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
                    <img
                      src={project.coverImage}
                      alt={name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5 space-y-3">
                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-foreground group-hover:text-primary">
                        {name}
                      </h3>
                      <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{loc}</span>
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
                        {summary}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground/80">
                        {org?.isTrusted ? (
                          <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        ) : (
                          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{org ? (locale === 'ar' ? org.nameAr : org.nameEn) : ''}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {project.handoverQuarter}
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>
      )}

      {/* Recently Published */}
      {recentListings.length > 0 && (
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              {t('sections.recentListings')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('sections.recentListingsSub')}</p>
          </div>
          <Link
            href={`/${locale}/marketplace/search?sort=newest`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <span>{t('hero.browseAll')}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {recentListings.map((item) => {
            const org = getOrganizationBySlug(item.organizationSlug)
            return (
              <PropertyCard
                key={item.id}
                listing={item}
                locale={locale}
                organizationName={org ? (locale === 'ar' ? org.nameAr : org.nameEn) : undefined}
                organizationTrusted={org?.isTrusted}
              />
            )
          })}
        </div>
      </section>
      )}

          </div>
  )
}
