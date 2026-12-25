export type ListingModerationStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'ARCHIVED'
  | 'RESUBMISSION_REQUIRED'

export type MarketplaceParticipationStatus =
  | 'NOT_ENROLLED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'WITHDRAWN'

export type TrustStatus = 'STANDARD' | 'TRUSTED'

export interface MarketplaceOrganizationProfile {
  participationStatus: MarketplaceParticipationStatus
  trustStatus: TrustStatus
  displayName: string
  displayNameAr: string
  bio: string
  bioAr: string
  publicEmail: string
  publicPhone: string
  operatingCities: string[]
  activatedAt: string | null
  verifiedAt: string | null
  verifiedBy: string | null
}

export interface ReadinessCheckItem {
  id: string
  labelKey: string
  isMet: boolean
  fixHintKey: string
}

export interface ModerationFeedback {
  reasonKey?: string
  notes?: string
  moderatedAt?: string
  moderatedBy?: string
  requestedChanges?: string[]
}

export interface MarketplaceListingSummary {
  id: string
  unitId: string
  unitNumber: string
  projectId: string
  projectName: string
  propertyType: string
  bedrooms: number
  bathrooms: number
  area: number
  price: number
  currency: string
  status: ListingModerationStatus
  coverImageUrl?: string
  imagesCount: number
  submittedAt?: string | null
  publishedAt?: string | null
  moderationFeedback?: ModerationFeedback
  viewsCount: number
  inquiriesCount: number
}
