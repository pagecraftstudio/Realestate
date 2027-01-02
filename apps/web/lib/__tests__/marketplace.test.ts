import { describe, expect, it } from 'vitest'
import { marketplaceFrom } from '@/lib/marketplace-data'
import type { PublicListing } from '@/lib/types-public-marketplace'

const listing = (id: string, over: Partial<PublicListing> = {}): PublicListing => ({
  id, slug: id, status: 'PUBLISHED', transactionType: 'BUY', propertyType: 'APARTMENT', titleEn: id, titleAr: id,
  descriptionEn: '', descriptionAr: '', city: 'Cairo', cityAr: 'القاهرة', district: '', districtAr: '',
  organizationSlug: 'o', price: 100, currency: 'EGP', areaSqm: 90, bedrooms: 2, bathrooms: 1, parkingSpaces: 0,
  finishingEn: '', finishingAr: '', handoverEn: '', handoverAr: '', amenitiesEn: [], amenitiesAr: [], images: [],
  isFeatured: false, publishedAt: '2027-01-01T00:00:00Z', ...over,
})

const m = marketplaceFrom([
  listing('a', { price: 300, bedrooms: 4 }),
  listing('b', { price: 100, city: 'Giza' }),
  listing('draft', { status: 'DRAFT' }),
])

describe('public marketplace helpers', () => {
  it('never returns a listing that is not published', () => {
    expect(m.getPublishedListings().map((l) => l.id)).toEqual(['a', 'b'])
    expect(m.getListingBySlug('draft')).toBeUndefined()
  })

  it('filters, sorts and counts cities', () => {
    expect(m.filterPublicListings({ bedrooms: 4 }).items.map((l) => l.id)).toEqual(['a'])
    expect(m.filterPublicListings({ sort: 'price_asc' }).items.map((l) => l.id)).toEqual(['b', 'a'])
    expect(m.getAvailableCities().map((c) => c.value)).toEqual(['Cairo', 'Giza'])
  })
})
