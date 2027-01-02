/**
 * Public marketplace read helpers, over whatever listings they are given.
 * What may be public is decided by the API; this only searches and sorts it.
 */
import type {
  MarketplaceSearchParams,
  MarketplaceSearchResult,
  PublicListing,
  PublicOrganizationProfile,
  PublicProject,
} from '@/lib/types-public-marketplace'

export function marketplaceFrom(
  all: PublicListing[],
  organizations: PublicOrganizationProfile[] = [],
  projects: PublicProject[] = [],
) {
  function getPublishedListings(): PublicListing[] {
    return all.filter((item) => item.status === 'PUBLISHED')
  }

  function getFeaturedListings(): PublicListing[] {
    return getPublishedListings().filter((item) => item.isFeatured)
  }

  function getListingBySlug(slug: string): PublicListing | undefined {
    return getPublishedListings().find((item) => item.slug === slug)
  }

  function getSimilarListings(listing: PublicListing, limit = 3): PublicListing[] {
    return getPublishedListings()
      .filter((item) => item.slug !== listing.slug)
      .sort((a, b) => {
        const aScore = (a.city === listing.city ? 2 : 0) + (a.propertyType === listing.propertyType ? 1 : 0)
        const bScore = (b.city === listing.city ? 2 : 0) + (b.propertyType === listing.propertyType ? 1 : 0)
        return bScore - aScore
      })
      .slice(0, limit)
  }

  function getPublicProjects(): PublicProject[] {
    return [...projects]
  }

  function getFeaturedProjects(): PublicProject[] {
    return projects.filter((p) => p.isFeatured)
  }

  function getProjectBySlug(slug: string): PublicProject | undefined {
    return projects.find((p) => p.slug === slug)
  }

  function getPublicOrganizations(): PublicOrganizationProfile[] {
    return [...organizations]
  }

  function getOrganizationBySlug(slug: string): PublicOrganizationProfile | undefined {
    return organizations.find((o) => o.slug === slug)
  }

  function getAvailableCities(): Array<{ value: string; labelAr: string; count: number }> {
    const map = new Map<string, { labelAr: string; count: number }>()
    for (const item of getPublishedListings()) {
      if (!item.city) continue
      const existing = map.get(item.city)
      if (existing) {
        existing.count += 1
      } else {
        map.set(item.city, { labelAr: item.cityAr, count: 1 })
      }
    }
    return Array.from(map.entries()).map(([value, meta]) => ({
      value,
      labelAr: meta.labelAr,
      count: meta.count,
    }))
  }

  function filterPublicListings(params: MarketplaceSearchParams = {}): MarketplaceSearchResult {
    const {
      q = '',
      city = 'ALL',
      type = 'ALL',
      transaction = 'ALL',
      bedrooms = null,
      minPrice = null,
      maxPrice = null,
      currency = 'ALL',
      project,
      org,
      sort = 'featured',
      page = 1,
      pageSize = 9,
    } = params

    const needle = q.trim().toLowerCase()

    let items = getPublishedListings().filter((item) => {
      if (city && city !== 'ALL' && item.city !== city) return false
      if (type && type !== 'ALL' && item.propertyType !== type) return false
      if (transaction && transaction !== 'ALL' && item.transactionType !== transaction) return false
      if (currency && currency !== 'ALL' && item.currency !== currency) return false
      if (bedrooms !== null && bedrooms !== undefined && item.bedrooms < bedrooms) return false
      if (minPrice !== null && minPrice !== undefined && item.price < minPrice) return false
      if (maxPrice !== null && maxPrice !== undefined && item.price > maxPrice) return false
      if (project && item.projectSlug !== project) return false
      if (org && item.organizationSlug !== org) return false
      if (needle) {
        const haystack = [
          item.titleEn,
          item.titleAr,
          item.descriptionEn,
          item.descriptionAr,
          item.city,
          item.cityAr,
          item.district,
          item.districtAr,
          item.propertyType,
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(needle)) return false
      }
      return true
    })

    switch (sort) {
      case 'newest':
        items = [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        break
      case 'price_asc':
        items = [...items].sort((a, b) => a.price - b.price)
        break
      case 'price_desc':
        items = [...items].sort((a, b) => b.price - a.price)
        break
      case 'area_desc':
        items = [...items].sort((a, b) => b.areaSqm - a.areaSqm)
        break
      case 'featured':
      default:
        items = [...items].sort(
          (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.publishedAt.localeCompare(a.publishedAt),
        )
        break
    }

    const total = items.length
    const safePageSize = Math.max(1, pageSize)
    const totalPages = Math.max(1, Math.ceil(total / safePageSize))
    const safePage = Math.min(Math.max(1, page), totalPages)
    const start = (safePage - 1) * safePageSize

    return {
      items: items.slice(start, start + safePageSize),
      total,
      page: safePage,
      pageSize: safePageSize,
      totalPages,
    }
  }

  return {
    getPublishedListings,
    getFeaturedListings,
    getListingBySlug,
    getSimilarListings,
    getPublicProjects,
    getFeaturedProjects,
    getProjectBySlug,
    getPublicOrganizations,
    getOrganizationBySlug,
    getAvailableCities,
    filterPublicListings,
  }
}
