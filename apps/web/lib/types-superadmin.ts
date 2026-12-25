export type AdminOrgStatus = 'ACTIVE' | 'TRIAL' | 'SUSPENDED'
export type AdminParticipationStatus = 'NOT_ENROLLED' | 'ACTIVE' | 'PAUSED' | 'WITHDRAWN'
export type AdminPlanTier = 'STARTER' | 'GROWTH' | 'ENTERPRISE'
export type AdminBillingStatus = 'ACTIVE' | 'TRIALING' | 'PAST_DUE' | 'CANCELLED'
export type AdminModerationStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'RESUBMISSION_REQUIRED'
  | 'APPEALED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'ARCHIVED'

export interface AdminOrganization {
  id: string
  name: string
  slug: string
  ownerName: string
  ownerEmail: string
  publicEmail: string
  publicPhone: string
  bioEn: string
  bioAr: string
  operatingCities: string[]
  status: AdminOrgStatus
  participationStatus: AdminParticipationStatus
  isTrusted: boolean
  trustedGrantedBy: string | null
  trustedGrantedAt: string | null
  trustedReason: string | null
  plan: AdminPlanTier
  billingStatus: AdminBillingStatus
  renewalDate: string
  seatsUsed: number
  seatsLimit: number
  publishedCount: number
  pendingCount: number
  approvedCount: number
  rejectedCount: number
  policyStrikes: number
  listingQuota: number
  createdAt: string
}

export interface ModerationDecisionRecord {
  id: string
  decision: AdminModerationStatus
  actorName: string
  reason: string
  decidedAt: string
}

export interface AdminListingItem {
  id: string
  unitNumber: string
  projectName: string
  organizationId: string
  organizationName: string
  organizationTrusted: boolean
  titleEn: string
  titleAr: string
  descriptionEn: string
  descriptionAr: string
  propertyType: string
  city: string
  district: string
  bedrooms: number
  bathrooms: number
  areaSqm: number
  price: number
  currency: string
  images: string[]
  status: AdminModerationStatus
  submittedAt: string
  publishedAt: string | null
  slaAgeHours: number
  viewsCount: number
  inquiriesCount: number
  isFeatured: boolean
  featuredSlot: 'HOMEPAGE_HERO' | 'SEARCH_TOP' | null
  featuredOrder: number | null
  featuredFrom: string | null
  featuredTo: string | null
  decisions: ModerationDecisionRecord[]
}

export interface PlatformAnnouncement {
  id: string
  titleEn: string
  titleAr: string
  bodyEn: string
  bodyAr: string
  severity: 'INFO' | 'WARNING' | 'CRITICAL'
  target: 'ALL_TENANTS' | 'MARKETPLACE_ACTIVE' | 'TRUSTED_ONLY'
  startsAt: string
  endsAt: string
  createdBy: string
  createdAt: string
}

export interface SupportTicket {
  id: string
  organizationName: string
  subject: string
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED'
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
  updatedAt: string
}

export interface PlatformAuditLog {
  id: string
  actorName: string
  actorRole: string
  action: string
  targetType: 'LISTING' | 'ORGANIZATION' | 'ANNOUNCEMENT' | 'SETTINGS' | 'FEATURED'
  targetId: string
  targetLabel: string
  organizationId: string | null
  organizationName: string | null
  reason: string | null
  before: Record<string, string | number | boolean | null> | null
  after: Record<string, string | number | boolean | null> | null
  createdAt: string
}

export interface PlatformSettings {
  maintenanceEnabled: boolean
  maintenanceMessageEn: string
  maintenanceMessageAr: string
  defaultPageSize: number
  slaTargetHours: number
  autoPauseAfterStrikes: number
  guidelinesEn: string
  guidelinesAr: string
  checklistItems: { id: string; labelEn: string; labelAr: string; enabled: boolean }[]
}

export interface PlatformAnalyticsPoint {
  month: string
  monthAr: string
  optedInOrgs: number
  publishedListings: number
  inquiries: number
}
