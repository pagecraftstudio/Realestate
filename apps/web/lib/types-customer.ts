export interface SavedFavoriteProperty {
  id: string
  unitId?: string
  slug?: string
  projectId?: string
  title: string
  projectName: string
  propertyType: string
  price: number
  currency: string
  bedrooms: number
  bathrooms: number
  area: number
  coverImageUrl: string
  savedAt: string
}

export interface SavedSearchAlert {
  id: string
  name: string
  propertyType?: string
  city?: string
  priceMax?: number
  bedrooms?: number
  createdAt: string
}

export type InquiryStatus = 'PENDING' | 'CONTACTED' | 'SCHEDULED' | 'RESOLVED' | 'CLOSED'

export interface CustomerInquiry {
  id: string
  unitId?: string
  unitNumber?: string
  projectId?: string
  projectName: string
  status: InquiryStatus
  message: string
  submittedAt: string
  agentName?: string
  viewingDate?: string | null
}

export interface CustomerProfile {
  fullName: string
  email: string
  phone: string
  avatarUrl?: string
}
