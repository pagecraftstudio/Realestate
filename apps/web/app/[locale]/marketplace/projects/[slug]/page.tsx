import { PreviewOnly } from '@/components/shared/preview-only'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { MapPin, Calendar, Check, ShieldCheck, Building2, ArrowLeft } from 'lucide-react'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import { buildPublicMetadata } from '@/lib/seo'
import { loadMarketplace } from '@/lib/marketplace-server'
import { PropertyGallery } from '@/components/public-marketplace/property-gallery'
import { PropertyCard } from '@/components/public-marketplace/property-card'
import { InquiryViewingPanel } from '@/components/public-marketplace/inquiry-viewing-panel'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { locale: string; slug: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { getProjectBySlug } = await loadMarketplace()
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const project = getProjectBySlug(params.slug)
  const tBrand = await getTranslations({ locale, namespace: 'marketingSite' })
  if (!project) {
    const t = await getTranslations({ locale, namespace: 'marketplace.meta' })
    return { title: t('projectNotFound'), robots: { index: false, follow: false } }
  }
  return buildPublicMetadata({
    locale,
    path: `marketplace/projects/${project.slug}`,
    title: locale === 'ar' ? project.nameAr : project.nameEn,
    description: locale === 'ar' ? project.summaryAr : project.summaryEn,
    image: project.coverImage,
    brandName: tBrand('brandWordmark'),
  })
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { filterPublicListings, getOrganizationBySlug, getProjectBySlug } = await loadMarketplace()
  if (!isSupportedLocale(params.locale)) notFound()
  const locale = params.locale as Locale
  const project = getProjectBySlug(params.slug)
  if (!project) notFound()

  const t = await getTranslations({ locale, namespace: 'marketplace' })
  const org = getOrganizationBySlug(project.organizationSlug)
  const { items: units } = filterPublicListings({ project: project.slug, pageSize: 12 })

  const name = locale === 'ar' ? project.nameAr : project.nameEn
  const description = locale === 'ar' ? project.descriptionAr : project.descriptionEn
  const city = locale === 'ar' ? project.cityAr : project.city
  const district = locale === 'ar' ? project.districtAr : project.district
  const amenities = locale === 'ar' ? project.amenitiesAr : project.amenitiesEn
  const orgName = org ? (locale === 'ar' ? org.nameAr : org.nameEn) : ''

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      <Link
        href={`/${locale}/marketplace`}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        <span>{t('actions.backToMarketplace')}</span>
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-8">
          <PropertyGallery images={project.gallery} title={name} />

          <div className="space-y-3 border-b border-border pb-6">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {name}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>{district}, {city}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>{t('specs.handover')}: {project.handoverQuarter}</span>
              </span>
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-foreground">{t('sections.projectOverview')}</h2>
            <p className="text-sm leading-7 text-muted-foreground">{description}</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-foreground">{t('sections.amenities')}</h2>
            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {amenities.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs font-medium text-foreground"
                >
                  <Check className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <PreviewOnly><InquiryViewingPanel subjectTitle={name} /></PreviewOnly>

          {org && (
            <div className="rounded-xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] text-muted-foreground">{t('sections.publishedBy')}</p>
                  <h3 className="text-sm font-bold text-foreground">{orgName}</h3>
                </div>
                {org.isTrusted ? (
                  <ShieldCheck className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                ) : (
                  <Building2 className="h-5 w-5 text-muted-foreground shrink-0" aria-hidden="true" />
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

      {/* Available Units */}
      <section className="space-y-6 border-t border-border pt-10">
        <h2 className="text-xl font-bold text-foreground">{t('sections.availableUnits')}</h2>
        {units.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('filters.emptyTitle')}</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {units.map((unit) => (
              <PropertyCard
                key={unit.id}
                listing={unit}
                locale={locale}
                organizationName={orgName}
                organizationTrusted={org?.isTrusted}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
