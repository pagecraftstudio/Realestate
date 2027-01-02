'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type {
  MarketplaceOrganizationProfile,
  MarketplaceListingSummary,
  ListingModerationStatus,
  MarketplaceParticipationStatus,
  ReadinessCheckItem,
} from '@/lib/types-publishing'
import type { Unit } from '@/lib/types-20b'

const URL = '/api/v1/marketplace'
const EMPTY_PROFILE: MarketplaceOrganizationProfile = {
  participationStatus: 'NOT_ENROLLED',
  trustStatus: 'STANDARD',
  displayName: '', displayNameAr: '', bio: '', bioAr: '', publicEmail: '', publicPhone: '',
  operatingCities: [], activatedAt: null, verifiedAt: null, verifiedBy: null,
}

export function useMarketplaceParticipation() {
  const queryClient = useQueryClient()
  const { data: profile = EMPTY_PROFILE, isLoading } = useQuery({
    queryKey: ['marketplace-org-profile'],
    queryFn: async () => (await api.get<MarketplaceOrganizationProfile>(`${URL}/profile`)).data,
  })
  const updateProfile = useMutation({
    mutationFn: async (updated: Partial<MarketplaceOrganizationProfile>) =>
      (await api.put<MarketplaceOrganizationProfile>(`${URL}/profile`, updated)).data,
    onSuccess: (next) => queryClient.setQueryData(['marketplace-org-profile'], next),
  })

  return {
    profile,
    isLoading,
    updateProfile: updateProfile.mutateAsync,
    isUpdating: updateProfile.isPending,
    updateError: updateProfile.error,
    setParticipationStatus: (participationStatus: MarketplaceParticipationStatus) =>
      updateProfile.mutateAsync({ participationStatus }),
  }
}

/** The server decides whether a submission is published or waits for review. */
const change = (unitId: string, action: 'submit' | 'unpublish') => api.post(`${URL}/units/${unitId}/${action}`)

export function useMarketplaceListings(filter?: { status?: ListingModerationStatus | 'ALL'; search?: string }) {
  const queryClient = useQueryClient()
  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['marketplace-listings'],
    queryFn: async () => (await api.get<MarketplaceListingSummary[]>(`${URL}/listings`)).data,
  })
  const q = filter?.search?.toLowerCase()
  const filteredListings = listings.filter(
    (item) =>
      (!filter?.status || filter.status === 'ALL' || item.status === filter.status) &&
      (!q || [item.unitNumber, item.projectName, item.propertyType].some((v) => v.toLowerCase().includes(q))),
  )
  const updateListingStatus = useMutation({
    mutationFn: ({ unitId, status }: { unitId: string; status: ListingModerationStatus }) =>
      change(unitId, status === 'DRAFT' ? 'unpublish' : 'submit'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['marketplace-listings'] }),
  })

  return { listings: filteredListings, allListings: listings, isLoading, updateListingStatus: updateListingStatus.mutateAsync, error: updateListingStatus.error }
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
  const areaNum = Number(unit.builtUpArea ?? (unit as { area?: number | string }).area ?? 0)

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
      isMet: (unit.bedrooms ?? 0) > 0 || !['APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE'].includes(unit.unitType ?? ''),
      fixHintKey: 'readinessChecklist.roomsSpecifiedHint',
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
  const listing = allListings.find((l) => l.unitId === unitId)
  const onSettled = () => queryClient.invalidateQueries({ queryKey: ['marketplace-listings'] })
  const submit = useMutation({ mutationFn: () => change(unitId, 'submit'), onSettled })
  const unpublish = useMutation({ mutationFn: () => change(unitId, 'unpublish'), onSettled })
  const failed = (submit.error ?? unpublish.error) as { response?: { data?: { error?: string } } } | null

  return {
    listing,
    status: (listing?.status ?? 'DRAFT') as ListingModerationStatus,
    readiness: evaluateUnitReadiness(unit),
    problem: failed ? (failed.response?.data?.error ?? '') : null,
    isSubmitting: submit.isPending,
    isUnpublishing: unpublish.isPending,
    submitForReview: () => submit.mutate(),
    unpublishListing: () => unpublish.mutate(),
    isTrustedOrg: profile.trustStatus === 'TRUSTED',
    isOrgActive: profile.participationStatus === 'ACTIVE',
  }
}
