/**
 * Strictly public Marketplace DTOs.
 *
 * These types intentionally exclude ALL internal CRM fields (lead sources,
 * commissions, internal agent notes, unit cost, owner contacts, pipeline stages,
 * and moderation strikes). Actual visibility enforcement belongs to the backend.
 */

export type PublicPropertyType =
  | 'APARTMENT'
  | 'VILLA'
  | 'TOWNHOUSE'
  | 'DUPLEX'
  | 'PENTHOUSE'
  | 'OFFICE'
  | 'STUDIO'
  | 'SHOP'
  | 'WAREHOUSE'
  | 'LAND_PLOT'
  | 'OTHER'

export type PublicTransactionType = 'BUY' | 'RENT'

export type PublicVisibilityStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'ARCHIVED'

export interface PublicOrganizationProfile {
  slug: string
  nameEn: string
  nameAr: string
  taglineEn: string
  taglineAr: string
  descriptionEn: string
  descriptionAr: string
  coverImage: string
  operatingCities: string[]
  isTrusted: boolean
  publicEmail: string
  publicPhone: string
  website?: string
  establishedYear: number
}

export interface PublicProject {
  slug: string
  nameEn: string
  nameAr: string
  summaryEn: string
  summaryAr: string
  descriptionEn: string
  descriptionAr: string
  city: string
  cityAr: string
  district: string
  districtAr: string
  organizationSlug: string
  coverImage: string
  gallery: string[]
  handoverQuarter: string
  amenitiesEn: string[]
  amenitiesAr: string[]
  isFeatured: boolean
}

export interface PublicListing {
  id: string
  slug: string
  status: PublicVisibilityStatus
  transactionType: PublicTransactionType
  propertyType: PublicPropertyType
  titleEn: string
  titleAr: string
  descriptionEn: string
  descriptionAr: string
  city: string
  cityAr: string
  district: string
  districtAr: string
  projectSlug?: string
  organizationSlug: string
  price: number
  currency: 'AED' | 'EGP' | 'SAR' | 'USD'
  areaSqm: number
  bedrooms: number
  bathrooms: number
  parkingSpaces: number
  finishingEn: string
  finishingAr: string
  handoverEn: string
  handoverAr: string
  amenitiesEn: string[]
  amenitiesAr: string[]
  images: string[]
  isFeatured: boolean
  publishedAt: string
}

export type MarketplaceSort = 'featured' | 'newest' | 'price_asc' | 'price_desc' | 'area_desc'

export interface MarketplaceSearchParams {
  q?: string
  city?: string
  type?: PublicPropertyType | 'ALL'
  transaction?: PublicTransactionType | 'ALL'
  bedrooms?: number | null
  minPrice?: number | null
  maxPrice?: number | null
  currency?: string | 'ALL'
  project?: string
  org?: string
  sort?: MarketplaceSort
  page?: number
  pageSize?: number
}

export interface MarketplaceSearchResult {
  items: PublicListing[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
