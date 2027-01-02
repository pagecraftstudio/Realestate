import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import { buildPublicMetadata } from '@/lib/seo'
import { loadMarketplace } from '@/lib/marketplace-server'
import { MarketplaceSearchClient } from '@/components/public-marketplace/marketplace-search-client'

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
    path: 'marketplace/search',
    title: t('searchTitle'),
    description: t('searchDescription'),
    brandName: tBrand('brandWordmark'),
    noIndex: true,
  })
}

export default async function MarketplaceSearchPage({ params }: PageProps) {
  if (!isSupportedLocale(params.locale)) notFound()
  const locale = params.locale as Locale
  const { listings, organizations } = await loadMarketplace()

  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-80 rounded-xl border border-border bg-muted animate-pulse" />
            ))}
          </div>
        </div>
      }
    >
      <MarketplaceSearchClient locale={locale} listings={listings} organizations={organizations} />
    </Suspense>
  )
}
