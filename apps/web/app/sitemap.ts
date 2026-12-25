import type { MetadataRoute } from 'next'
import { buildPublicUrl } from '@/lib/seo'

const MARKETING_PATHS = ['', 'features', 'solutions', 'pricing', 'contact'] as const

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()

  return MARKETING_PATHS.flatMap((subPath) => {
    const enUrl = buildPublicUrl('en', subPath)
    const arUrl = buildPublicUrl('ar', subPath)
    const priority = subPath === '' ? 1.0 : subPath === 'contact' ? 0.9 : 0.8

    return (['en', 'ar'] as const).map((locale) => ({
      url: locale === 'en' ? enUrl : arUrl,
      lastModified,
      changeFrequency: subPath === '' ? 'weekly' : 'monthly',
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
