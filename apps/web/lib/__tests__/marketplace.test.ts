import { describe, expect, it } from 'vitest'
import {
  filterPublicListings,
  getAvailableCities,
  getListingBySlug,
  getOrganizationBySlug,
  getPublishedListings,
  getPublicProjects,
} from '@/lib/marketplace-data'
import { formatMoney } from '@/lib/currency'

describe('Public Marketplace data adapter & visibility invariants', () => {
  it('never exposes non-PUBLISHED listings via public helpers', () => {
    const listings = getPublishedListings()
    expect(listings.length).toBeGreaterThan(0)
    expect(listings.every((item) => item.status === 'PUBLISHED')).toBe(true)
    expect(getListingBySlug('internal-draft-must-never-appear')).toBeUndefined()
  })

  it('filters by transaction type, property type, city, bedrooms, and currency accurately', () => {
    const rentListings = filterPublicListings({ transaction: 'RENT' })
    expect(rentListings.items.every((l) => l.transactionType === 'RENT')).toBe(true)

    const dubaiVillas = filterPublicListings({ city: 'Dubai', type: 'PENTHOUSE' })
    expect(dubaiVillas.total).toBe(1)
    expect(dubaiVillas.items[0]?.slug).toBe('full-floor-sky-penthouse-dubai-marina')

    const largeHomes = filterPublicListings({ bedrooms: 4 })
    expect(largeHomes.items.every((l) => l.bedrooms >= 4)).toBe(true)

    const egpOnly = filterPublicListings({ currency: 'EGP' })
    expect(egpOnly.items.every((l) => l.currency === 'EGP')).toBe(true)
  })

  it('sorts listings by ascending and descending price cleanly', () => {
    const asc = filterPublicListings({ sort: 'price_asc', pageSize: 20 }).items
    for (let i = 1; i < asc.length; i++) {
      expect(asc[i].price).toBeGreaterThanOrEqual(asc[i - 1].price)
    }

    const desc = filterPublicListings({ sort: 'price_desc', pageSize: 20 }).items
    for (let i = 1; i < desc.length; i++) {
      expect(desc[i].price).toBeLessThanOrEqual(desc[i - 1].price)
    }
  })

  it('paginates results predictably and clamps out-of-range pages', () => {
    const page1 = filterPublicListings({ pageSize: 2, page: 1 })
    const clamped = filterPublicListings({ pageSize: 2, page: 999 })
    expect(page1.items).toHaveLength(2)
    expect(page1.totalPages).toBeGreaterThan(1)
    expect(clamped.page).toBe(page1.totalPages)
  })

  it('resolves bilingual metadata, cities, projects, and organizations', () => {
    const cities = getAvailableCities()
    expect(cities.some((c) => c.value === 'Dubai' && c.labelAr === 'دبي')).toBe(true)
    expect(getPublicProjects().length).toBeGreaterThan(0)
    expect(getOrganizationBySlug('prestige-developments')?.isTrusted).toBe(true)
    expect(formatMoney(11800000, 'AED', { locale: 'en' })).toContain('AED')
  })
})
