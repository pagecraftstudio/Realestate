import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'

export function getSiteUrl(): string {
  const raw = process.env['NEXT_PUBLIC_APP_URL']?.trim()
  if (raw && /^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, '')
  }
  return 'http://localhost:3000'
}

export function buildPublicUrl(locale: Locale, subPath = ''): string {
  const base = getSiteUrl()
  const cleanSub = subPath.replace(/^\/+/, '').replace(/\/+$/, '')
  return cleanSub ? `${base}/${locale}/${cleanSub}` : `${base}/${locale}`
}

interface PublicMetadataOptions {
  locale:      Locale
  path?:       string
  title:       string
  description: string
  image?:      string
  brandName:   string
  noIndex?:    boolean
}

/**
 * Generates localized Next.js Metadata with canonical URL, hreflang alternates,
 * Open Graph, and Twitter Card values for public marketing and marketplace routes.
 */
export function buildPublicMetadata({
  locale,
  path = '',
  title,
  description,
  image = '/images/hero-architecture.jpg',
  brandName,
  noIndex = false,
}: PublicMetadataOptions): Metadata {
  const canonicalUrl = buildPublicUrl(locale, path)
  const enUrl = buildPublicUrl('en', path)
  const arUrl = buildPublicUrl('ar', path)
  const ogImageUrl = image.startsWith('http') ? image : `${getSiteUrl()}${image}`

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en:          enUrl,
        ar:          arUrl,
        'x-default': enUrl,
      },
    },
    openGraph: {
      title,
      description,
      url:      canonicalUrl,
      siteName: brandName,
      locale:   locale === 'ar' ? 'ar_EG' : 'en_US',
      type:     'website',
      images: [
        {
          url:    ogImageUrl,
          width:  1200,
          height: 675,
          alt:    title,
        },
      ],
    },
    twitter: {
      card:        'summary_large_image',
      title,
      description,
      images:      [ogImageUrl],
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
  }
}

/**
 * Safe JSON-LD serializer preventing accidental </script> tag breakout.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export function buildOrganizationJsonLd(locale: Locale, name: string, description: string) {
  const siteUrl = getSiteUrl()
  return {
    '@context': 'https://schema.org',
    '@type':    'Organization',
    name,
    description,
    url:        buildPublicUrl(locale),
    logo:       `${siteUrl}/brand/ablaj-app-icon-512.png`,
    brand: {
      '@type': 'Brand',
      name:    'ABLAJ',
    },
  }
}

export function buildSoftwareJsonLd(locale: Locale, name: string, description: string) {
  return {
    '@context':            'https://schema.org',
    '@type':               'SoftwareApplication',
    name,
    description,
    url:                   buildPublicUrl(locale),
    applicationCategory:   'BusinessApplication',
    operatingSystem:       'Web',
    inLanguage:            locale === 'ar' ? 'ar' : 'en',
  }
}

export function buildFaqJsonLd(items: Array<{ question: string; answer: string }>) {
  return {
    '@context':   'https://schema.org',
    '@type':      'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name:    item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text:    item.answer,
      },
    })),
  }
}
