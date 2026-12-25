'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useCallback } from 'react'
import type {
  SavedFavoriteProperty,
  SavedSearchAlert,
  CustomerInquiry,
  CustomerProfile,
} from '@/lib/types-customer'

const FAVORITES_KEY = 'ablaj_customer_favorites'
const SEARCHES_KEY = 'ablaj_customer_saved_searches'
const INQUIRIES_KEY = 'ablaj_customer_inquiries'
const PROFILE_KEY = 'ablaj_customer_profile'

const INITIAL_FAVORITES: SavedFavoriteProperty[] = [
  {
    id: 'fav-101',
    unitId: 'unit-101',
    slug: 'marina-2br-waterfront-residence-dubai',
    projectId: 'proj-1',
    title: 'Luxury 2BR Apartment with Marina View',
    projectName: 'Marina Bay Tower',
    propertyType: 'APARTMENT',
    price: 2450000,
    currency: 'AED',
    bedrooms: 2,
    bathrooms: 2,
    area: 145,
    coverImageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
    savedAt: '2026-02-10T11:00:00Z',
  },
  {
    id: 'fav-201',
    unitId: 'unit-201',
    slug: 'full-floor-sky-penthouse-dubai-marina',
    projectId: 'proj-2',
    title: 'Exclusive 4BR Penthouse Duplex',
    projectName: 'Palm Horizon Residences',
    propertyType: 'PENTHOUSE',
    price: 9200000,
    currency: 'AED',
    bedrooms: 4,
    bathrooms: 5,
    area: 420,
    coverImageUrl: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80',
    savedAt: '2026-02-12T14:30:00Z',
  },
]

const INITIAL_SEARCHES: SavedSearchAlert[] = [
  {
    id: 'search-1',
    name: 'Dubai Marina - 2+ Bed Apartments under 3M AED',
    propertyType: 'APARTMENT',
    city: 'Dubai',
    priceMax: 3000000,
    bedrooms: 2,
    createdAt: '2026-02-01T09:00:00Z',
  },
]

const INITIAL_INQUIRIES: CustomerInquiry[] = [
  {
    id: 'inq-101',
    unitId: 'unit-101',
    unitNumber: '101',
    projectId: 'proj-1',
    projectName: 'Marina Bay Tower',
    status: 'SCHEDULED',
    message: 'Interested in scheduling a weekend site viewing for this 2BR waterfront unit.',
    submittedAt: '2026-02-14T10:15:00Z',
    agentName: 'Karim Al-Sayed',
    viewingDate: '2026-02-20T14:00:00Z',
  },
  {
    id: 'inq-102',
    unitId: 'unit-102',
    unitNumber: '102',
    projectId: 'proj-1',
    projectName: 'Marina Bay Tower',
    status: 'CONTACTED',
    message: 'Requesting installment payment schedule and service charge breakdown.',
    submittedAt: '2026-02-16T16:45:00Z',
    agentName: 'Nourhan El-Din',
    viewingDate: null,
  },
]

const INITIAL_PROFILE: CustomerProfile = {
  fullName: 'Tarek Zهران',
  email: 'tarek.z@client-investor.com',
  phone: '+971 50 123 4567',
}

function getStored<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch {
    // fallback
  }
  return fallback
}

function setStored<T>(key: string, data: T) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    // ignore
  }
}

export function useCustomerFavorites() {
  const queryClient = useQueryClient()

  const { data: favorites = INITIAL_FAVORITES } = useQuery({
    queryKey: ['customer-favorites'],
    queryFn: () => getStored(FAVORITES_KEY, INITIAL_FAVORITES),
    staleTime: 1000 * 60 * 5,
  })

  const mutation = useMutation({
    mutationFn: async (property: SavedFavoriteProperty) => {
      const current = getStored(FAVORITES_KEY, INITIAL_FAVORITES)
      const exists = current.some((f) => f.unitId === property.unitId || f.id === property.id)
      const next = exists
        ? current.filter((f) => f.unitId !== property.unitId && f.id !== property.id)
        : [property, ...current]
      setStored(FAVORITES_KEY, next)
      return next
    },
    onSuccess: (next) => {
      queryClient.setQueryData(['customer-favorites'], next)
    },
  })

  const isFavorite = useCallback(
    (unitId?: string) => {
      if (!unitId) return false
      return favorites.some((f) => f.unitId === unitId)
    },
    [favorites],
  )

  return {
    favorites,
    toggleFavorite: mutation.mutateAsync,
    isFavorite,
    isPending: mutation.isPending,
  }
}

export function useCustomerSavedSearches() {
  const queryClient = useQueryClient()

  const { data: searches = INITIAL_SEARCHES } = useQuery({
    queryKey: ['customer-searches'],
    queryFn: () => getStored(SEARCHES_KEY, INITIAL_SEARCHES),
    staleTime: 1000 * 60 * 5,
  })

  const createMutation = useMutation({
    mutationFn: async (search: Omit<SavedSearchAlert, 'id' | 'createdAt'>) => {
      const current = getStored(SEARCHES_KEY, INITIAL_SEARCHES)
      const newItem: SavedSearchAlert = {
        ...search,
        id: `search-${Date.now()}`,
        createdAt: new Date().toISOString(),
      }
      const next = [newItem, ...current]
      setStored(SEARCHES_KEY, next)
      return next
    },
    onSuccess: (next) => {
      queryClient.setQueryData(['customer-searches'], next)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const current = getStored(SEARCHES_KEY, INITIAL_SEARCHES)
      const next = current.filter((s) => s.id !== id)
      setStored(SEARCHES_KEY, next)
      return next
    },
    onSuccess: (next) => {
      queryClient.setQueryData(['customer-searches'], next)
    },
  })

  return {
    searches,
    createSearch: createMutation.mutateAsync,
    deleteSearch: deleteMutation.mutateAsync,
  }
}

export function useCustomerInquiries() {
  const { data: inquiries = INITIAL_INQUIRIES } = useQuery({
    queryKey: ['customer-inquiries'],
    queryFn: () => getStored(INQUIRIES_KEY, INITIAL_INQUIRIES),
    staleTime: 1000 * 60 * 5,
  })

  return { inquiries }
}

export function useCustomerProfile() {
  const queryClient = useQueryClient()

  const { data: profile = INITIAL_PROFILE } = useQuery({
    queryKey: ['customer-profile'],
    queryFn: () => getStored(PROFILE_KEY, INITIAL_PROFILE),
    staleTime: 1000 * 60 * 5,
  })

  const updateMutation = useMutation({
    mutationFn: async (updated: Partial<CustomerProfile>) => {
      const current = getStored(PROFILE_KEY, INITIAL_PROFILE)
      const next = { ...current, ...updated }
      setStored(PROFILE_KEY, next)
      return next
    },
    onSuccess: (next) => {
      queryClient.setQueryData(['customer-profile'], next)
    },
  })

  return {
    profile,
    updateProfile: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
  }
}
