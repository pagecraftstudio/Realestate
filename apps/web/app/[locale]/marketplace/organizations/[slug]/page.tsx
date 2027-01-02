import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { MapPin, Mail, Phone, ShieldCheck, Building2, ArrowLeft } from 'lucide-react'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import { buildPublicMetadata } from '@/lib/seo'
import { loadMarketplace } from '@/lib/marketplace-server'
import { PropertyCard } from '@/components/public-marketplace/property-card'
import { badgeStyles } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { locale: string; slug: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { getOrganizationBySlug } = await loadMarketplace()
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const org = getOrganizationBySlug(params.slug)
  const tBrand = await getTranslations({ locale, namespace: 'marketingSite' })
  if (!org) {
    const t = await getTranslations({ locale, namespace: 'marketplace.meta' })
    return { title: t('orgNotFound'), robots: { index: false, follow: false } }
  }
  return buildPublicMetadata({
    locale,
    path: `marketplace/organizations/${org.slug}`,
    title: locale === 'ar' ? org.nameAr : org.nameEn,
    description: locale === 'ar' ? org.taglineAr : org.taglineEn,
    image: org.coverImage || undefined,
    brandName: tBrand('brandWordmark'),
  })
}

export default async function PublicOrganizationPage({ params }: PageProps) {
  const { filterPublicListings, getOrganizationBySlug, getPublicProjects } = await loadMarketplace()
  if (!isSupportedLocale(params.locale)) notFound()
  const locale = params.locale as Locale
  const org = getOrganizationBySlug(params.slug)
  if (!org) notFound()

  const t = await getTranslations({ locale, namespace: 'marketplace' })
  const name = locale === 'ar' ? org.nameAr : org.nameEn
  const description = locale === 'ar' ? org.descriptionAr : org.descriptionEn
  const { items: listings } = filterPublicListings({ org: org.slug, pageSize: 480 })
  const projects = getPublicProjects().filter((p) => p.organizationSlug === org.slug)

  return (
    <div className="space-y-12 pb-20">
      {/* Cover Hero */}
      <section className="relative h-64 w-full overflow-hidden bg-brand-indigo sm:h-72">
        {org.coverImage && <img src={org.coverImage} alt={name} className="h-full w-full object-cover opacity-45" />}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-indigo via-brand-indigo/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6 lg:px-8 text-brand-ivory space-y-3">
          <Link
            href={`/${locale}/marketplace`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-ivory/80 hover:text-brand-ivory"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t('actions.backToMarketplace')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">{name}</h1>
            {org.isTrusted && (
              <span className={cn(badgeStyles({ tone: 'neutral' }), 'border-brand-champagne/40 bg-brand-champagne text-brand-indigo font-semibold')}>
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('badges.trusted')}</span>
              </span>
            )}
          </div>
          <p className="max-w-2xl text-sm text-brand-ivory/85">
            {locale === 'ar' ? org.taglineAr : org.taglineEn}
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Bio + Approved Public Contact Channels ONLY */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h2 className="text-lg font-bold text-foreground">{t('sections.overview')}</h2>
            <p className="text-sm leading-7 text-muted-foreground">{description}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
              {org.establishedYear > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>{t('specs.established', { year: String(org.establishedYear) })}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>{org.operatingCities.join(' · ')}</span>
              </span>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-6 space-y-3">
            <h2 className="text-sm font-bold text-foreground">{t('sections.publicContact')}</h2>
            <div className="space-y-2.5 text-xs">
              {org.publicEmail && (
              <a
                href={`mailto:${org.publicEmail}`}
                dir="ltr"
                className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 font-medium text-foreground hover:border-primary/40 hover:text-primary"
              >
                <Mail className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span className="truncate">{org.publicEmail}</span>
              </a>
              )}
              {org.publicPhone && (
              <a
                href={`tel:${org.publicPhone.replace(/\s+/g, '')}`}
                dir="ltr"
                className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 font-medium text-foreground hover:border-primary/40 hover:text-primary"
              >
                <Phone className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span>{org.publicPhone}</span>
              </a>
              )}
            </div>
          </section>
        </div>

        {/* Public Projects */}
        {projects.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-bold text-foreground">{t('sections.featuredProjects')}</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <Link
                  key={project.slug}
                  href={`/${locale}/marketplace/projects/${project.slug}`}
                  className="group overflow-hidden rounded-xl border border-border bg-card transition hover:border-primary/40 hover:shadow-md"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
                    <img
                      src={project.coverImage}
                      alt={locale === 'ar' ? project.nameAr : project.nameEn}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <h3 className="text-base font-bold text-foreground group-hover:text-primary">
                      {locale === 'ar' ? project.nameAr : project.nameEn}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {locale === 'ar' ? project.districtAr : project.district}, {locale === 'ar' ? project.cityAr : project.city}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Published Listings */}
        <section className="space-y-5">
          <h2 className="text-xl font-bold text-foreground">{t('sections.availableUnits')}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((item) => (
              <PropertyCard
                key={item.id}
                listing={item}
                locale={locale}
                organizationName={name}
                organizationTrusted={org.isTrusted}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
