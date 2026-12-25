import type { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl()

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/en', '/ar', '/en/', '/ar/'],
        disallow: [
          '/dashboard',
          '/analytics',
          '/reports',
          '/leads',
          '/customers',
          '/pipeline',
          '/viewings',
          '/offers',
          '/reservations',
          '/deals',
          '/contracts',
          '/projects',
          '/buildings',
          '/units',
          '/property-matching',
          '/payments',
          '/installments',
          '/commissions',
          '/tasks',
          '/calendar',
          '/communication',
          '/marketing',
          '/team',
          '/settings',
          '/marketplace-listings',
          '/admin',
          '/account',
          '/en/account',
          '/ar/account',
          '/login',
          '/register',
          '/api/',
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  }
}
