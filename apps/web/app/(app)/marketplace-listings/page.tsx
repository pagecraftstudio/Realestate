import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { MarketplaceListingsClient } from './marketplace-listings-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('publishing')
  return { title: t('listingsTitle') }
}

export default function MarketplaceListingsPage() {
  return (
    <Suspense fallback={null}>
      <MarketplaceListingsClient />
    </Suspense>
  )
}
