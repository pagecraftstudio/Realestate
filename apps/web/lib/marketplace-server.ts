import { cache } from 'react'
import { marketplaceFrom } from '@/lib/marketplace-data'
import type { PublicListing, PublicOrganizationProfile, PublicPropertyType } from '@/lib/types-public-marketplace'

interface ApiListing {
  id: string; publishedAt: Date | string; projectName: string; city: string | null; unitType: PublicPropertyType
  finishing: string; price: number; currency: PublicListing['currency']; area: number; bedrooms: number; bathrooms: number
  parking?: number; images: string[]
  company: { slug: string; name: string; nameAr: string; phone: string; email: string; bio: string; bioAr: string; cities: string[]; trusted: boolean }
}

const TYPES: Record<string, [string, string]> = {
  APARTMENT: ['Apartment', 'شقة'], VILLA: ['Villa', 'فيلا'], TOWNHOUSE: ['Townhouse', 'تاون هاوس'], DUPLEX: ['Duplex', 'دوبلكس'],
  PENTHOUSE: ['Penthouse', 'بنتهاوس'], STUDIO: ['Studio', 'استوديو'], OFFICE: ['Office', 'مكتب'], SHOP: ['Shop', 'محل'],
  WAREHOUSE: ['Warehouse', 'مخزن'], LAND_PLOT: ['Land plot', 'قطعة أرض'], OTHER: ['Unit', 'وحدة'],
}
const FINISHING: Record<string, [string, string]> = {
  UNFINISHED: ['Unfinished', 'بدون تشطيب'], SEMI_FINISHED: ['Semi-finished', 'نصف تشطيب'], FINISHED: ['Finished', 'متشطب'],
  FURNISHED: ['Furnished', 'مفروش'], LUXURY: ['Luxury finish', 'تشطيب فاخر'],
}

export function toListing(a: ApiListing): PublicListing {
  const [typeEn, typeAr] = TYPES[a.unitType] ?? TYPES['OTHER']!
  const [finishingEn, finishingAr] = FINISHING[a.finishing] ?? ['', '']
  const city = a.city ?? ''
  return {
    id: a.id, slug: a.id, status: 'PUBLISHED', transactionType: 'BUY', propertyType: a.unitType,
    titleEn: `${typeEn} in ${a.projectName}`, titleAr: `${typeAr} في ${a.projectName}`,
    descriptionEn: '', descriptionAr: '',
    city, cityAr: city, district: a.projectName, districtAr: a.projectName,
    organizationSlug: a.company.slug, price: a.price, currency: a.currency, areaSqm: a.area,
    bedrooms: a.bedrooms, bathrooms: a.bathrooms, parkingSpaces: a.parking ?? 0,
    finishingEn, finishingAr, handoverEn: '', handoverAr: '', amenitiesEn: [], amenitiesAr: [],
    images: a.images, isFeatured: false, publishedAt: new Date(a.publishedAt).toISOString(),
  }
}

function toOrganization(c: ApiListing['company']): PublicOrganizationProfile {
  return {
    slug: c.slug, nameEn: c.name, nameAr: c.nameAr || c.name, taglineEn: '', taglineAr: '',
    descriptionEn: c.bio, descriptionAr: c.bioAr || c.bio, coverImage: '', operatingCities: c.cities,
    isTrusted: c.trusted, publicEmail: c.email, publicPhone: c.phone, establishedYear: 0,
  }
}

/** Read straight from the API package: going through HTTP would put every visitor in one rate limit. */
export const loadMarketplace = cache(async () => {
  const rows: ApiListing[] = []
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { publicListings } = require('api') as { publicListings: (page: number) => Promise<{ data: ApiListing[]; total: number }> }
    // shortcut: loads up to 480 listings and filters in memory; search in the database beyond that
    for (let page = 1; page <= 20; page++) {
      const result = await publicListings(page)
      rows.push(...result.data)
      if (rows.length >= result.total || !result.data.length) break
    }
  } catch (err) {
    console.error('[marketplace] could not load listings:', err)
  }
  const organizations = new Map(rows.map((r) => [r.company.slug, toOrganization(r.company)]))
  const listings = rows.map(toListing)
  const list = [...organizations.values()]
  return { ...marketplaceFrom(listings, list), listings, organizations: list }
})

export async function companySiteFor(host: string): Promise<string | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { companySite } = require('api') as { companySite: (host: string) => Promise<string | null> }
    return await companySite(host)
  } catch (err) {
    console.error('[marketplace] could not look up the domain:', err)
    return null
  }
}
