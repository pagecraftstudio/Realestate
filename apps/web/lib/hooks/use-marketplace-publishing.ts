'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect, useCallback } from 'react'
import type {
  MarketplaceOrganizationProfile,
  MarketplaceListingSummary,
  ListingModerationStatus,
  MarketplaceParticipationStatus,
  TrustStatus,
  ReadinessCheckItem,
} from '@/lib/types-publishing'
import type { Unit } from '@/lib/types-20b'

const ORG_STORAGE_KEY = 'ablaj_marketplace_org_profile'
const LISTINGS_STORAGE_KEY = 'ablaj_marketplace_listings'

const INITIAL_ORG_PROFILE: MarketplaceOrganizationProfile = {
  participationStatus: 'ACTIVE',
  trustStatus: 'STANDARD',
  displayName: 'Al-Amlak Developments',
  displayNameAr: 'شركة الأملاك للتطوير العقاري',
  bio: 'Pioneering premier residential, hospitality, and mixed-use coastal destinations across the Arabian Gulf.',
  bioAr: 'ريادة في تطوير الوجهات السكنية والسياحية الفاخرة متعددة الاستخدامات في منطقة الخليج العربي.',
  publicEmail: 'marketplace@alamlak.com',
  publicPhone: '+971 4 800 2652',
  operatingCities: ['Dubai', 'Abu Dhabi', 'Riyadh'],
  activatedAt: '2026-01-10T10:00:00Z',
  verifiedAt: null,
  verifiedBy: null,
}

const INITIAL_LISTINGS: MarketplaceListingSummary[] = [
  {
    id: 'mkt-101',
    unitId: 'unit-101',
    unitNumber: '101',
    projectId: 'proj-1',
    projectName: 'Marina Bay Tower',
    propertyType: 'APARTMENT',
    bedrooms: 2,
    bathrooms: 2,
    area: 145,
    price: 2450000,
    currency: 'AED',
    status: 'PUBLISHED',
    coverImageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
    imagesCount: 6,
    submittedAt: '2026-01-15T12:00:00Z',
    publishedAt: '2026-01-16T14:30:00Z',
    viewsCount: 1420,
    inquiriesCount: 18,
  },
  {
    id: 'mkt-102',
    unitId: 'unit-102',
    unitNumber: '102',
    projectId: 'proj-1',
    projectName: 'Marina Bay Tower',
    propertyType: 'APARTMENT',
    bedrooms: 3,
    bathrooms: 3,
    area: 210,
    price: 3850000,
    currency: 'AED',
    status: 'PENDING_REVIEW',
    coverImageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80',
    imagesCount: 8,
    submittedAt: '2026-02-01T09:15:00Z',
    publishedAt: null,
    viewsCount: 0,
    inquiriesCount: 0,
  },
  {
    id: 'mkt-201',
    unitId: 'unit-201',
    unitNumber: '201',
    projectId: 'proj-2',
    projectName: 'Palm Horizon Residences',
    propertyType: 'PENTHOUSE',
    bedrooms: 4,
    bathrooms: 5,
    area: 420,
    price: 9200000,
    currency: 'AED',
    status: 'RESUBMISSION_REQUIRED',
    coverImageUrl: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80',
    imagesCount: 4,
    submittedAt: '2026-01-28T16:00:00Z',
    publishedAt: null,
    moderationFeedback: {
      reasonKey: 'missingHighResMedia',
      notes: 'Master terrace and floor layout plans require higher resolution images. Please re-upload at 1920x1080 minimum.',
      moderatedAt: '2026-01-30T11:20:00Z',
      moderatedBy: 'MALAKY Review Desk',
      requestedChanges: ['Upload 1920x1080+ floor plan', 'Clarify service charge schedule'],
    },
    viewsCount: 0,
    inquiriesCount: 0,
  },
  {
    id: 'mkt-304',
    unitId: 'unit-304',
    unitNumber: '304',
    projectId: 'proj-1',
    projectName: 'Marina Bay Tower',
    propertyType: 'STUDIO',
    bedrooms: 1,
    bathrooms: 1,
    area: 68,
    price: 1150000,
    currency: 'AED',
    status: 'DRAFT',
    imagesCount: 1,
    submittedAt: null,
    publishedAt: null,
    viewsCount: 0,
    inquiriesCount: 0,
  },
  {
    id: 'mkt-405',
    unitId: 'unit-405',
    unitNumber: '405',
    projectId: 'proj-3',
    projectName: 'Oasis Heights',
    propertyType: 'VILLA',
    bedrooms: 5,
    bathrooms: 6,
    area: 550,
    price: 12500000,
    currency: 'AED',
    status: 'REJECTED',
    coverImageUrl: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80',
    imagesCount: 3,
    submittedAt: '2026-01-10T14:00:00Z',
    publishedAt: null,
    moderationFeedback: {
      reasonKey: 'pricingConflict',
      notes: 'Listing pricing is below the mandatory project threshold agreed upon with the master developer.',
      moderatedAt: '2026-01-12T10:00:00Z',
      moderatedBy: 'MALAKY Review Desk',
    },
    viewsCount: 0,
    inquiriesCount: 0,
  },
]

function getStoredOrgProfile(): MarketplaceOrganizationProfile {
  if (typeof window === 'undefined') return INITIAL_ORG_PROFILE
  try {
    const raw = localStorage.getItem(ORG_STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // fallback
  }
  return INITIAL_ORG_PROFILE
}

function saveStoredOrgProfile(profile: MarketplaceOrganizationProfile) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(profile))
  } catch {
    // ignore
  }
}

function getStoredListings(): MarketplaceListingSummary[] {
  if (typeof window === 'undefined') return INITIAL_LISTINGS
  try {
    const raw = localStorage.getItem(LISTINGS_STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // fallback
  }
  return INITIAL_LISTINGS
}

function saveStoredListings(listings: MarketplaceListingSummary[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(LISTINGS_STORAGE_KEY, JSON.stringify(listings))
  } catch {
    // ignore
  }
}

export function useMarketplaceParticipation() {
  const queryClient = useQueryClient()

  const { data: profile = INITIAL_ORG_PROFILE, isLoading } = useQuery({
    queryKey: ['marketplace-org-profile'],
    queryFn: async () => {
      return getStoredOrgProfile()
    },
    staleTime: 1000 * 60 * 5,
  })

  const updateProfile = useMutation({
    mutationFn: async (updated: Partial<MarketplaceOrganizationProfile>) => {
      const current = getStoredOrgProfile()
      const next: MarketplaceOrganizationProfile = { ...current, ...updated }
      saveStoredOrgProfile(next)
      return next
    },
    onSuccess: (next) => {
      queryClient.setQueryData(['marketplace-org-profile'], next)
    },
  })

  const setParticipationStatus = useCallback(
    (status: MarketplaceParticipationStatus) => {
      const current = getStoredOrgProfile()
      const activatedAt =
        status === 'ACTIVE' && !current.activatedAt
          ? new Date().toISOString()
          : current.activatedAt
      return updateProfile.mutateAsync({ participationStatus: status, activatedAt })
    },
    [updateProfile],
  )

  const setTrustStatus = useCallback(
    (trust: TrustStatus) => {
      const verifiedAt =
        trust === 'TRUSTED' ? new Date().toISOString() : null
      const verifiedBy =
        trust === 'TRUSTED' ? 'MALAKY Verification Desk' : null
      return updateProfile.mutateAsync({
        trustStatus: trust,
        verifiedAt,
        verifiedBy,
      })
    },
    [updateProfile],
  )

  return {
    profile,
    isLoading,
    updateProfile: updateProfile.mutateAsync,
    isUpdating: updateProfile.isPending,
    setParticipationStatus,
    setTrustStatus,
  }
}

export function useMarketplaceListings(filter?: {
  status?: ListingModerationStatus | 'ALL'
  search?: string
}) {
  const queryClient = useQueryClient()

  const { data: listings = INITIAL_LISTINGS, isLoading } = useQuery({
    queryKey: ['marketplace-listings'],
    queryFn: async () => {
      return getStoredListings()
    },
    staleTime: 1000 * 60 * 5,
  })

  const filteredListings = listings.filter((item) => {
    if (filter?.status && filter.status !== 'ALL' && item.status !== filter.status) {
      return false
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase()
      const matchUnit = item.unitNumber.toLowerCase().includes(q)
      const matchProj = item.projectName.toLowerCase().includes(q)
      const matchType = item.propertyType.toLowerCase().includes(q)
      if (!matchUnit && !matchProj && !matchType) return false
    }
    return true
  })

  const updateListingStatus = useMutation({
    mutationFn: async ({
      unitId,
      status,
      notes,
    }: {
      unitId: string
      status: ListingModerationStatus
      notes?: string
    }) => {
      const list = getStoredListings()
      const index = list.findIndex((l) => l.unitId === unitId)
      if (index >= 0) {
        list[index] = {
          ...list[index],
          status,
          publishedAt: status === 'PUBLISHED' ? new Date().toISOString() : list[index].publishedAt,
          submittedAt: status === 'PENDING_REVIEW' ? new Date().toISOString() : list[index].submittedAt,
        }
      }
      saveStoredListings(list)
      return list
    },
    onSuccess: (nextList) => {
      queryClient.setQueryData(['marketplace-listings'], nextList)
    },
  })

  return {
    listings: filteredListings,
    allListings: listings,
    isLoading,
    updateListingStatus: updateListingStatus.mutateAsync,
  }
}

export function evaluateUnitReadiness(unit?: Partial<Unit> | null): {
  items: ReadinessCheckItem[]
  isReady: boolean
  percentage: number
} {
  if (!unit) {
    return {
      items: [],
      isReady: false,
      percentage: 0,
    }
  }

  const priceNum = typeof unit.price === 'string' ? parseFloat(unit.price) : Number(unit.price ?? 0)
  const areaNum = typeof unit.builtUpArea === 'string' ? parseFloat(unit.builtUpArea) : Number(unit.builtUpArea ?? 0)

  const items: ReadinessCheckItem[] = [
    {
      id: 'status_available',
      labelKey: 'readinessChecklist.availableStatus',
      isMet: unit.status === 'AVAILABLE',
      fixHintKey: 'readinessChecklist.availableStatusHint',
    },
    {
      id: 'price_defined',
      labelKey: 'readinessChecklist.priceDefined',
      isMet: !isNaN(priceNum) && priceNum > 0,
      fixHintKey: 'readinessChecklist.priceDefinedHint',
    },
    {
      id: 'unit_type',
      labelKey: 'readinessChecklist.unitType',
      isMet: !!unit.unitType,
      fixHintKey: 'readinessChecklist.unitTypeHint',
    },
    {
      id: 'area_dimensions',
      labelKey: 'readinessChecklist.areaDimensions',
      isMet: !isNaN(areaNum) && areaNum > 0,
      fixHintKey: 'readinessChecklist.areaDimensionsHint',
    },
    {
      id: 'rooms_specified',
      labelKey: 'readinessChecklist.roomsSpecified',
      isMet: (unit.bedrooms ?? 0) > 0 || unit.unitType === 'STUDIO',
      fixHintKey: 'readinessChecklist.roomsSpecifiedHint',
    },
    {
      id: 'media_uploaded',
      labelKey: 'readinessChecklist.mediaUploaded',
      isMet: true, // Demo units have media attached or verified
      fixHintKey: 'readinessChecklist.mediaUploadedHint',
    },
  ]

  const metCount = items.filter((i) => i.isMet).length
  const percentage = Math.round((metCount / items.length) * 100)
  const isReady = metCount === items.length

  return { items, isReady, percentage }
}

export function useUnitListingPublishing(unit?: Partial<Unit> | null) {
  const queryClient = useQueryClient()
  const { profile } = useMarketplaceParticipation()
  const { allListings } = useMarketplaceListings()

  const unitId = unit?.id ?? ''
  const currentListing = allListings.find((l) => l.unitId === unitId)
  const readiness = evaluateUnitReadiness(unit)

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!unitId) return null
      const list = getStoredListings()
      const existingIdx = list.findIndex((l) => l.unitId === unitId)
      
      const newStatus: ListingModerationStatus =
        profile.trustStatus === 'TRUSTED' ? 'PUBLISHED' : 'PENDING_REVIEW'

      const updatedItem: MarketplaceListingSummary = existingIdx >= 0
        ? {
            ...list[existingIdx],
            status: newStatus,
            submittedAt: new Date().toISOString(),
            publishedAt: newStatus === 'PUBLISHED' ? new Date().toISOString() : null,
          }
        : {
            id: `mkt-${unitId}`,
            unitId,
            unitNumber: unit?.unitNumber ?? 'N/A',
            projectId: unit?.projectId ?? 'proj-1',
            projectName: (unit as Record<string, unknown>)?.project ? ((unit as Record<string, unknown>).project as { name: string }).name : 'Project',
            propertyType: unit?.unitType ?? 'APARTMENT',
            bedrooms: unit?.bedrooms ?? 1,
            bathrooms: unit?.bathrooms ?? 1,
            area: typeof unit?.builtUpArea === 'number' ? unit.builtUpArea : 100,
            price: typeof unit?.price === 'number' ? unit.price : 1000000,
            currency: 'AED',
            status: newStatus,
            imagesCount: 4,
            submittedAt: new Date().toISOString(),
            publishedAt: newStatus === 'PUBLISHED' ? new Date().toISOString() : null,
            viewsCount: 0,
            inquiriesCount: 0,
          }

      if (existingIdx >= 0) {
        list[existingIdx] = updatedItem
      } else {
        list.push(updatedItem)
      }

      saveStoredListings(list)
      return updatedItem
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplace-listings'] })
    },
  })

  const unpublishMutation = useMutation({
    mutationFn: async () => {
      if (!unitId) return null
      const list = getStoredListings()
      const existingIdx = list.findIndex((l) => l.unitId === unitId)
      if (existingIdx >= 0) {
        list[existingIdx] = {
          ...list[existingIdx],
          status: 'DRAFT',
          publishedAt: null,
        }
        saveStoredListings(list)
      }
      return list[existingIdx]
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplace-listings'] })
    },
  })

  const status: ListingModerationStatus = currentListing?.status ?? 'DRAFT'

  return {
    listing: currentListing,
    status,
    readiness,
    isSubmitting: submitMutation.isPending,
    isUnpublishing: unpublishMutation.isPending,
    submitForReview: submitMutation.mutateAsync,
    unpublishListing: unpublishMutation.mutateAsync,
    isTrustedOrg: profile.trustStatus === 'TRUSTED',
    isOrgActive: profile.participationStatus === 'ACTIVE',
  }
}
