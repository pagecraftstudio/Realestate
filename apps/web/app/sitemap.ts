import type { MetadataRoute } from 'next'
import { buildPublicUrl } from '@/lib/seo'
import { loadMarketplace } from '@/lib/marketplace-server'

export const dynamic = 'force-dynamic'

const STATIC_PUBLIC_PATHS = ['', 'features', 'solutions', 'pricing', 'contact', 'marketplace'] as const

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { getPublishedListings, getPublicProjects, getPublicOrganizations } = await loadMarketplace()
  const lastModified = new Date()

  const dynamicPaths = [
    ...getPublishedListings().map((item) => `marketplace/properties/${item.slug}`),
    ...getPublicProjects().map((item) => `marketplace/projects/${item.slug}`),
    ...getPublicOrganizations().map((item) => `marketplace/organizations/${item.slug}`),
  ]

  const allPaths = [...STATIC_PUBLIC_PATHS, ...dynamicPaths]

  return allPaths.flatMap((subPath) => {
    const enUrl = buildPublicUrl('en', subPath)
    const arUrl = buildPublicUrl('ar', subPath)
    const priority =
      subPath === '' ? 1.0 : subPath === 'marketplace' || subPath === 'contact' ? 0.9 : 0.75

    return (['en', 'ar'] as const).map((locale) => ({
      url: locale === 'en' ? enUrl : arUrl,
      lastModified,
      changeFrequency: subPath === '' || subPath === 'marketplace' ? 'weekly' : 'monthly',
      priority,
      alternates: {
        languages: {
          en: enUrl,
          ar: arUrl,
        },
      },
    }))
  })
}
