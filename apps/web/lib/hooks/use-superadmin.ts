'use client'

import { useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  AdminListingItem,
  AdminModerationStatus,
  AdminOrganization,
  PlatformAnalyticsPoint,
  PlatformAnnouncement,
  PlatformAuditLog,
  PlatformSettings,
  SupportTicket,
} from '@/lib/types-superadmin'

const STORE_KEY = 'malaky_superadmin_state_v1'

interface SuperadminState {
  organizations: AdminOrganization[]
  listings: AdminListingItem[]
  announcements: PlatformAnnouncement[]
  tickets: SupportTicket[]
  auditLogs: PlatformAuditLog[]
  settings: PlatformSettings
}

const INITIAL_ORGANIZATIONS: AdminOrganization[] = [
  {
    id: 'org-prestige',
    name: 'Prestige Developments',
    slug: 'prestige-developments',
    ownerName: 'Ahmed Al-Mansouri',
    ownerEmail: 'admin@demo-prestige.com',
    publicEmail: 'inquiries@prestige-dev.com',
    publicPhone: '+971 4 800 7737',
    bioEn: 'Boutique residential and waterfront developments across Dubai, Abu Dhabi, and New Cairo.',
    bioAr: 'مشاريع سكنية وواجهات مائية فاخرة في دبي وأبوظبي والقاهرة الجديدة.',
    operatingCities: ['Dubai', 'Abu Dhabi', 'New Cairo'],
    status: 'ACTIVE',
    participationStatus: 'ACTIVE',
    isTrusted: true,
    trustedGrantedBy: 'Layla Mansour (Platform Admin)',
    trustedGrantedAt: '2026-01-12T09:30:00Z',
    trustedReason: 'Completed corporate registry audit and 12 consecutive compliant listings.',
    plan: 'ENTERPRISE',
    billingStatus: 'ACTIVE',
    renewalDate: '2027-01-15',
    seatsUsed: 38,
    seatsLimit: 75,
    publishedCount: 24,
    pendingCount: 1,
    approvedCount: 31,
    rejectedCount: 1,
    policyStrikes: 0,
    listingQuota: 200,
    createdAt: '2025-06-18T08:00:00Z',
  },
  {
    id: 'org-al-amlak',
    name: 'Al-Amlak Urban Living',
    slug: 'al-amlak-urban',
    ownerName: 'Khaled Ibrahim',
    ownerEmail: 'ops@alamlak-urban.com',
    publicEmail: 'sales@alamlak-urban.com',
    publicPhone: '+20 2 2610 4420',
    bioEn: 'Mixed-use gated communities designed for modern families in New Cairo and 6th of October.',
    bioAr: 'مجتمعات سكنية متكاملة متعددة الاستخدامات في القاهرة الجديدة والسادس من أكتوبر.',
    operatingCities: ['New Cairo', 'Sheikh Zayed'],
    status: 'ACTIVE',
    participationStatus: 'ACTIVE',
    isTrusted: false,
    trustedGrantedBy: null,
    trustedGrantedAt: null,
    trustedReason: null,
    plan: 'GROWTH',
    billingStatus: 'ACTIVE',
    renewalDate: '2027-03-01',
    seatsUsed: 19,
    seatsLimit: 30,
    publishedCount: 11,
    pendingCount: 2,
    approvedCount: 14,
    rejectedCount: 2,
    policyStrikes: 1,
    listingQuota: 60,
    createdAt: '2025-09-04T11:20:00Z',
  },
  {
    id: 'org-nile-horizon',
    name: 'Nile Horizon Estates',
    slug: 'nile-horizon',
    ownerName: 'Mona El-Gendy',
    ownerEmail: 'mona@nilehorizon.eg',
    publicEmail: 'hello@nilehorizon.eg',
    publicPhone: '+20 100 554 9102',
    bioEn: 'Advisory and brokerage team focusing on coastal villas in North Coast and El Gouna.',
    bioAr: 'فريق استشارات ووساطة عقارية متخصص في الفيلات الساحلية بالساحل الشمالي والجونة.',
    operatingCities: ['North Coast', 'El Gouna', 'Cairo'],
    status: 'ACTIVE',
    participationStatus: 'ACTIVE',
    isTrusted: false,
    trustedGrantedBy: null,
    trustedGrantedAt: null,
    trustedReason: null,
    plan: 'STARTER',
    billingStatus: 'ACTIVE',
    renewalDate: '2027-02-10',
    seatsUsed: 7,
    seatsLimit: 10,
    publishedCount: 6,
    pendingCount: 1,
    approvedCount: 8,
    rejectedCount: 0,
    policyStrikes: 0,
    listingQuota: 20,
    createdAt: '2025-11-11T14:40:00Z',
  },
  {
    id: 'org-riyadh-crest',
    name: 'Riyadh Crest Properties',
    slug: 'riyadh-crest',
    ownerName: 'Faisal Al-Qahtani',
    ownerEmail: 'faisal@riyadhcrest.sa',
    publicEmail: 'desk@riyadhcrest.sa',
    publicPhone: '+966 11 490 8821',
    bioEn: 'Commercial offices and premium residential towers across northern Riyadh.',
    bioAr: 'مكاتب تجارية وأبراج سكنية راقية في شمال الرياض.',
    operatingCities: ['Riyadh', 'Jeddah'],
    status: 'TRIAL',
    participationStatus: 'PAUSED',
    isTrusted: false,
    trustedGrantedBy: null,
    trustedGrantedAt: null,
    trustedReason: null,
    plan: 'GROWTH',
    billingStatus: 'TRIALING',
    renewalDate: '2027-01-09',
    seatsUsed: 12,
    seatsLimit: 30,
    publishedCount: 3,
    pendingCount: 0,
    approvedCount: 3,
    rejectedCount: 1,
    policyStrikes: 0,
    listingQuota: 60,
    createdAt: '2026-01-02T10:15:00Z',
  },
  {
    id: 'org-redsea-capital',
    name: 'Red Sea Capital Group',
    slug: 'red-sea-capital',
    ownerName: 'Youssef Darwish',
    ownerEmail: 'youssef@redseacapital.com',
    publicEmail: 'info@redseacapital.com',
    publicPhone: '+20 122 800 3190',
    bioEn: 'Hospitality residences and investment portfolios along the Red Sea coast.',
    bioAr: 'وحدات ضيافة ومحافظ استثمارية على ساحل البحر الأحمر.',
    operatingCities: ['Hurghada', 'Sahl Hasheesh'],
    status: 'ACTIVE',
    participationStatus: 'NOT_ENROLLED',
    isTrusted: false,
    trustedGrantedBy: null,
    trustedGrantedAt: null,
    trustedReason: null,
    plan: 'ENTERPRISE',
    billingStatus: 'PAST_DUE',
    renewalDate: '2026-12-18',
    seatsUsed: 29,
    seatsLimit: 75,
    publishedCount: 0,
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    policyStrikes: 0,
    listingQuota: 200,
    createdAt: '2025-10-22T16:00:00Z',
  },
]

const INITIAL_LISTINGS: AdminListingItem[] = [
  {
    id: 'lst-1001',
    unitNumber: 'A-1204',
    projectName: 'Palm Vista Residence',
    organizationId: 'org-al-amlak',
    organizationName: 'Al-Amlak Urban Living',
    organizationTrusted: false,
    titleEn: 'Corner 3BR Apartment Overlooking Central Lagoon',
    titleAr: 'شقة ناصية 3 غرف نوم بإطلالة مباشرة على البحيرة المركزية',
    descriptionEn: 'Bright corner residence with wide terrace, subterranean parking, and 7-year installment plan ready for delivery in Q4 2027.',
    descriptionAr: 'وحدة ناصية مشرقة بتراس واسع وموقف سيارات خاص وخطة سداد حتى 7 سنوات جاهزة للتسليم في الربع الرابع 2027.',
    propertyType: 'APARTMENT',
    city: 'New Cairo',
    district: 'Fifth Settlement',
    bedrooms: 3,
    bathrooms: 3,
    areaSqm: 192,
    price: 8450000,
    currency: 'EGP',
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'PENDING_REVIEW',
    submittedAt: '2026-12-23T06:30:00Z',
    publishedAt: null,
    slaAgeHours: 34,
    viewsCount: 0,
    inquiriesCount: 0,
    isFeatured: false,
    featuredSlot: null,
    featuredOrder: null,
    featuredFrom: null,
    featuredTo: null,
    decisions: [],
  },
  {
    id: 'lst-1002',
    unitNumber: 'V-14',
    projectName: 'Cove Sanctuary Villas',
    organizationId: 'org-nile-horizon',
    organizationName: 'Nile Horizon Estates',
    organizationTrusted: false,
    titleEn: 'Standalone Sea-View Villa with Private Pool',
    titleAr: 'فيلا مستقلة مطلة على البحر مع مسبح خاص',
    descriptionEn: 'Four-bedroom coastal villa on a 520 sqm landscaped plot, steps from the boardwalk and private beach club.',
    descriptionAr: 'فيلا ساحلية من 4 غرف نوم على قطعة أرض بمساحة 520 م² على بُعد خطوات من الشاطئ الخاص.',
    propertyType: 'VILLA',
    city: 'North Coast',
    district: 'Ras El Hekma',
    bedrooms: 4,
    bathrooms: 5,
    areaSqm: 340,
    price: 29500000,
    currency: 'EGP',
    images: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'PENDING_REVIEW',
    submittedAt: '2026-12-24T04:00:00Z',
    publishedAt: null,
    slaAgeHours: 14,
    viewsCount: 0,
    inquiriesCount: 0,
    isFeatured: false,
    featuredSlot: null,
    featuredOrder: null,
    featuredFrom: null,
    featuredTo: null,
    decisions: [],
  },
  {
    id: 'lst-1003',
    unitNumber: 'PH-02',
    projectName: 'Marina Bay Tower',
    organizationId: 'org-prestige',
    organizationName: 'Prestige Developments',
    organizationTrusted: true,
    titleEn: 'Full-Floor Sky Penthouse with Panoramic Marina Deck',
    titleAr: 'بنتهاوس طابق كامل بإطلالة بانورامية على المارينا',
    descriptionEn: 'Turnkey penthouse crafted in travertine and walnut with double-height living hall, private lift, and 360-degree terrace.',
    descriptionAr: 'بنتهاوس جاهز بتشطيبات فاخرة من الحجر الطبيعي والخشب مع مصعد خاص وتراس بانورامي.',
    propertyType: 'PENTHOUSE',
    city: 'Dubai',
    district: 'Dubai Marina',
    bedrooms: 4,
    bathrooms: 5,
    areaSqm: 445,
    price: 11800000,
    currency: 'AED',
    images: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'PUBLISHED',
    submittedAt: '2026-12-10T09:00:00Z',
    publishedAt: '2026-12-10T09:05:00Z',
    slaAgeHours: 1,
    viewsCount: 3820,
    inquiriesCount: 44,
    isFeatured: true,
    featuredSlot: 'HOMEPAGE_HERO',
    featuredOrder: 1,
    featuredFrom: '2026-12-15',
    featuredTo: '2027-01-31',
    decisions: [
      {
        id: 'dec-1',
        decision: 'PUBLISHED',
        actorName: 'Auto-Publish (Trusted Org)',
        reason: 'Organization holds verified administrative trust status.',
        decidedAt: '2026-12-10T09:05:00Z',
      },
    ],
  },
  {
    id: 'lst-1004',
    unitNumber: 'B-804',
    projectName: 'Zayed Park Lofts',
    organizationId: 'org-al-amlak',
    organizationName: 'Al-Amlak Urban Living',
    organizationTrusted: false,
    titleEn: 'Duplex Garden Loft with Double-Height Living Room',
    titleAr: 'دوبلكس بحديقة خاصة وغرفة معيشة بارتفاع مزدوج',
    descriptionEn: 'Ground duplex with direct garden access and flexible 6-year installment plan.',
    descriptionAr: 'دوبلكس أرضي بمدخل مباشر للحديقة وخطة سداد مرنة حتى 6 سنوات.',
    propertyType: 'DUPLEX',
    city: 'Sheikh Zayed',
    district: 'Beverly Hills Axis',
    bedrooms: 3,
    bathrooms: 4,
    areaSqm: 255,
    price: 11200000,
    currency: 'EGP',
    images: [
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'RESUBMISSION_REQUIRED',
    submittedAt: '2026-12-21T12:00:00Z',
    publishedAt: null,
    slaAgeHours: 68,
    viewsCount: 0,
    inquiriesCount: 0,
    isFeatured: false,
    featuredSlot: null,
    featuredOrder: null,
    featuredFrom: null,
    featuredTo: null,
    decisions: [
      {
        id: 'dec-2',
        decision: 'RESUBMISSION_REQUIRED',
        actorName: 'Layla Mansour',
        reason: 'Cover photo contains an overlaid phone watermark. Please upload clean unwatermarked photography.',
        decidedAt: '2026-12-22T09:15:00Z',
      },
    ],
  },
  {
    id: 'lst-1005',
    unitNumber: 'O-512',
    projectName: 'King Fahd Business Terrace',
    organizationId: 'org-riyadh-crest',
    organizationName: 'Riyadh Crest Properties',
    organizationTrusted: false,
    titleEn: 'Executive Grade-A Office Suite — Northern Riyadh',
    titleAr: 'مكتب تنفيذي فئة A — شمال الرياض',
    descriptionEn: 'Fitted corporate suite with meeting room partition, fiber backbone, and 4 reserved basement bays.',
    descriptionAr: 'مكتب مؤسسي مجهز بقاعة اجتماعات وبنية ألياف بصرية و4 مواقف سيارات محجوزة.',
    propertyType: 'OFFICE',
    city: 'Riyadh',
    district: 'Al Olaya',
    bedrooms: 0,
    bathrooms: 2,
    areaSqm: 180,
    price: 2650000,
    currency: 'SAR',
    images: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'APPEALED',
    submittedAt: '2026-12-22T15:00:00Z',
    publishedAt: null,
    slaAgeHours: 41,
    viewsCount: 0,
    inquiriesCount: 0,
    isFeatured: false,
    featuredSlot: null,
    featuredOrder: null,
    featuredFrom: null,
    featuredTo: null,
    decisions: [
      {
        id: 'dec-3',
        decision: 'REJECTED',
        actorName: 'Omar Farouk',
        reason: 'Missing commercial occupancy certificate reference for office suite listing.',
        decidedAt: '2026-12-23T10:30:00Z',
      },
    ],
  },
  {
    id: 'lst-1006',
    unitNumber: 'T-301',
    projectName: 'Saadiyat Courtyard Homes',
    organizationId: 'org-prestige',
    organizationName: 'Prestige Developments',
    organizationTrusted: true,
    titleEn: 'Architectural 3BR Townhouse near Cultural District',
    titleAr: 'تاون هاوس معماري 3 غرف نوم بالقرب من المنطقة الثقافية',
    descriptionEn: 'Limestone-clad townhouse featuring shaded courtyard, maid suite, and smart climate controls.',
    descriptionAr: 'تاون هاوس مكسو بالحجر الجيري مع فناء مظلل وغرفة مربية وأنظمة تكييف ذكية.',
    propertyType: 'TOWNHOUSE',
    city: 'Abu Dhabi',
    district: 'Saadiyat Island',
    bedrooms: 3,
    bathrooms: 4,
    areaSqm: 285,
    price: 5900000,
    currency: 'AED',
    images: [
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'PUBLISHED',
    submittedAt: '2026-12-05T10:00:00Z',
    publishedAt: '2026-12-05T10:03:00Z',
    slaAgeHours: 0,
    viewsCount: 2140,
    inquiriesCount: 27,
    isFeatured: true,
    featuredSlot: 'SEARCH_TOP',
    featuredOrder: 2,
    featuredFrom: '2026-12-10',
    featuredTo: '2027-01-15',
    decisions: [],
  },
]

const INITIAL_ANNOUNCEMENTS: PlatformAnnouncement[] = [
  {
    id: 'ann-1',
    titleEn: 'Scheduled Marketplace Indexing Maintenance',
    titleAr: 'صيانة مجدولة لفهرس بحث السوق',
    bodyEn: 'Public search indexing will refresh on Sunday between 02:00 and 03:00 UTC. CRM workspaces remain fully operational.',
    bodyAr: 'سيتم تحديث فهرس البحث العام يوم الأحد من الساعة 02:00 إلى 03:00 UTC مع استمرار عمل مساحات عمل الشركات بشكل كامل.',
    severity: 'INFO',
    target: 'MARKETPLACE_ACTIVE',
    startsAt: '2026-12-26T02:00:00Z',
    endsAt: '2026-12-27T04:00:00Z',
    createdBy: 'Layla Mansour',
    createdAt: '2026-12-22T14:00:00Z',
  },
  {
    id: 'ann-2',
    titleEn: 'Updated Media Quality Guidelines (1920px Recommended)',
    titleAr: 'تحديث إرشادات جودة الصور (دقة 1920 بكسل موصى بها)',
    bodyEn: 'Please remove phone numbers and agency watermarks before submitting listings for moderation review.',
    bodyAr: 'يرجى إزالة أرقام الهواتف والعلامات المائية قبل إرسال العقارات لمراجعة النشر.',
    severity: 'WARNING',
    target: 'ALL_TENANTS',
    startsAt: '2026-12-15T00:00:00Z',
    endsAt: '2027-01-15T00:00:00Z',
    createdBy: 'Omar Farouk',
    createdAt: '2026-12-15T08:30:00Z',
  },
]

const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: 'tkt-901',
    organizationName: 'Riyadh Crest Properties',
    subject: 'Appeal documentation for Grade-A office suite O-512',
    status: 'OPEN',
    priority: 'HIGH',
    updatedAt: '2026-12-24T08:20:00Z',
  },
  {
    id: 'tkt-902',
    organizationName: 'Al-Amlak Urban Living',
    subject: 'Requesting corporate verification checklist for Trusted status',
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
    updatedAt: '2026-12-23T16:10:00Z',
  },
  {
    id: 'tkt-903',
    organizationName: 'Red Sea Capital Group',
    subject: 'Invoice renewal date extension inquiry',
    status: 'RESOLVED',
    priority: 'LOW',
    updatedAt: '2026-12-20T11:45:00Z',
  },
]

const INITIAL_AUDIT_LOGS: PlatformAuditLog[] = [
  {
    id: 'aud-1',
    actorName: 'Layla Mansour',
    actorRole: 'SUPER_ADMIN',
    action: 'TRUST_GRANTED',
    targetType: 'ORGANIZATION',
    targetId: 'org-prestige',
    targetLabel: 'Prestige Developments',
    organizationId: 'org-prestige',
    organizationName: 'Prestige Developments',
    reason: 'Completed corporate registry audit and 12 consecutive compliant listings.',
    before: { isTrusted: false },
    after: { isTrusted: true },
    createdAt: '2026-12-22T09:30:00Z',
  },
  {
    id: 'aud-2',
    actorName: 'Layla Mansour',
    actorRole: 'SUPER_ADMIN',
    action: 'MODERATION_CHANGES_REQUESTED',
    targetType: 'LISTING',
    targetId: 'lst-1004',
    targetLabel: 'B-804 · Zayed Park Lofts',
    organizationId: 'org-al-amlak',
    organizationName: 'Al-Amlak Urban Living',
    reason: 'Cover photo contains an overlaid phone watermark. Please upload clean unwatermarked photography.',
    before: { status: 'PENDING_REVIEW' },
    after: { status: 'RESUBMISSION_REQUIRED' },
    createdAt: '2026-12-22T09:15:00Z',
  },
  {
    id: 'aud-3',
    actorName: 'Omar Farouk',
    actorRole: 'SUPER_ADMIN',
    action: 'LISTING_FEATURED',
    targetType: 'FEATURED',
    targetId: 'lst-1003',
    targetLabel: 'PH-02 · Marina Bay Tower',
    organizationId: 'org-prestige',
    organizationName: 'Prestige Developments',
    reason: 'Q4 flagship waterfront placement selected for homepage spotlight.',
    before: { isFeatured: false, featuredSlot: null },
    after: { isFeatured: true, featuredSlot: 'HOMEPAGE_HERO' },
    createdAt: '2026-12-15T10:00:00Z',
  },
]

const INITIAL_SETTINGS: PlatformSettings = {
  maintenanceEnabled: false,
  maintenanceMessageEn: 'Scheduled maintenance is in progress. Marketplace publishing will resume shortly.',
  maintenanceMessageAr: 'تجري حالياً أعمال صيانة مجدولة. سيُستأنف نشر العقارات قريباً.',
  defaultPageSize: 25,
  slaTargetHours: 24,
  autoPauseAfterStrikes: 3,
  guidelinesEn: 'Prohibited: watermarked images with phone numbers, duplicate spam listings, unverifiable pricing without explicit ISO currency, and third-party broker logos.',
  guidelinesAr: 'الممنوعات: الصور ذات العلامات المائية أو أرقام الهاتف، التكرار العشوائي، الأسعار بدون عملة ISO صريحة، وشعارات الوسطاء غير المصرح بهم.',
  checklistItems: [
    { id: 'mediaQuality', labelEn: 'Unwatermarked high-resolution photos', labelAr: 'صور عالية الدقة دون علامات مائية', enabled: true },
    { id: 'accurateCopy', labelEn: 'Accurate EN/AR copy matching unit specs', labelAr: 'وصف دقيق بالعربية والإنجليزية مطابق للوحدة', enabled: true },
    { id: 'explicitPricing', labelEn: 'Explicit ISO currency on listing price', labelAr: 'عملة ISO صريحة مع السعر', enabled: true },
    { id: 'locationValid', labelEn: 'Verified city and district registry match', labelAr: 'مطابقة المدينة والمنطقة مع السجل', enabled: true },
  ],
}

export const ANALYTICS_TREND: PlatformAnalyticsPoint[] = [
  { month: 'Jul', monthAr: 'يوليو', optedInOrgs: 14, publishedListings: 118, inquiries: 410 },
  { month: 'Aug', monthAr: 'أغسطس', optedInOrgs: 18, publishedListings: 156, inquiries: 560 },
  { month: 'Sep', monthAr: 'سبتمبر', optedInOrgs: 22, publishedListings: 210, inquiries: 745 },
  { month: 'Oct', monthAr: 'أكتوبر', optedInOrgs: 27, publishedListings: 268, inquiries: 930 },
  { month: 'Nov', monthAr: 'نوفمبر', optedInOrgs: 32, publishedListings: 334, inquiries: 1190 },
  { month: 'Dec', monthAr: 'ديسمبر', optedInOrgs: 38, publishedListings: 412, inquiries: 1485 },
]

function loadState(): SuperadminState {
  const fallback: SuperadminState = {
    organizations: INITIAL_ORGANIZATIONS,
    listings: INITIAL_LISTINGS,
    announcements: INITIAL_ANNOUNCEMENTS,
    tickets: INITIAL_TICKETS,
    auditLogs: INITIAL_AUDIT_LOGS,
    settings: INITIAL_SETTINGS,
  }
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SuperadminState>
      return {
        organizations: parsed.organizations ?? INITIAL_ORGANIZATIONS,
        listings: parsed.listings ?? INITIAL_LISTINGS,
        announcements: parsed.announcements ?? INITIAL_ANNOUNCEMENTS,
        tickets: parsed.tickets ?? INITIAL_TICKETS,
        auditLogs: parsed.auditLogs ?? INITIAL_AUDIT_LOGS,
        settings: parsed.settings ?? INITIAL_SETTINGS,
      }
    }
  } catch {
    // ignore storage errors
  }
  return fallback
}

function persistState(state: SuperadminState) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state))
  } catch {
    // ignore storage errors
  }
}

export function canAccessSuperadmin(role?: string | null): boolean {
  return role === 'SUPER_ADMIN'
}

export function useSuperadminState() {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: ['superadmin-state'],
    queryFn: async () => loadState(),
    staleTime: 1000 * 60 * 5,
  })

  const state: SuperadminState = query.data ?? {
    organizations: INITIAL_ORGANIZATIONS,
    listings: INITIAL_LISTINGS,
    announcements: INITIAL_ANNOUNCEMENTS,
    tickets: INITIAL_TICKETS,
    auditLogs: INITIAL_AUDIT_LOGS,
    settings: INITIAL_SETTINGS,
  }

  const mutateState = useMutation({
    mutationFn: async (updater: (prev: SuperadminState) => SuperadminState) => {
      const prev = loadState()
      const next = updater(prev)
      persistState(next)
      return next
    },
    onSuccess: (next) => {
      qc.setQueryData(['superadmin-state'], next)
    },
  })

  const decideListing = useCallback(
    (payload: {
      listingId: string
      decision: AdminModerationStatus
      reason: string
    }) =>
      mutateState.mutateAsync((prev) => {
        const listing = prev.listings.find((l) => l.id === payload.listingId)
        if (!listing) return prev
        const now = new Date().toISOString()
        const prevStatus = listing.status
        const decisionRecord = {
          id: `dec-${Date.now()}`,
          decision: payload.decision,
          actorName: 'MALAKY Platform Admin',
          reason: payload.reason,
          decidedAt: now,
        }
        const listings = prev.listings.map((l) =>
          l.id === payload.listingId
            ? {
                ...l,
                status: payload.decision,
                publishedAt:
                  payload.decision === 'PUBLISHED' ? now : l.publishedAt,
                isFeatured:
                  payload.decision === 'SUSPENDED' ||
                  payload.decision === 'ARCHIVED' ||
                  payload.decision === 'REJECTED'
                    ? false
                    : l.isFeatured,
                decisions: [decisionRecord, ...l.decisions],
              }
            : l,
        )
        const actionMap: Record<string, string> = {
          PUBLISHED: 'MODERATION_APPROVED',
          RESUBMISSION_REQUIRED: 'MODERATION_CHANGES_REQUESTED',
          REJECTED: 'MODERATION_REJECTED',
          SUSPENDED: 'LISTING_SUSPENDED',
          ARCHIVED: 'LISTING_ARCHIVED',
        }
        const auditEntry: PlatformAuditLog = {
          id: `aud-${Date.now()}`,
          actorName: 'MALAKY Platform Admin',
          actorRole: 'SUPER_ADMIN',
          action: actionMap[payload.decision] ?? `LISTING_${payload.decision}`,
          targetType: 'LISTING',
          targetId: listing.id,
          targetLabel: `${listing.unitNumber} · ${listing.projectName}`,
          organizationId: listing.organizationId,
          organizationName: listing.organizationName,
          reason: payload.reason,
          before: { status: prevStatus },
          after: { status: payload.decision },
          createdAt: now,
        }
        return {
          ...prev,
          listings,
          auditLogs: [auditEntry, ...prev.auditLogs],
        }
      }),
    [mutateState],
  )

  const updateOrgTrust = useCallback(
    (payload: { orgId: string; isTrusted: boolean; reason: string }) =>
      mutateState.mutateAsync((prev) => {
        const org = prev.organizations.find((o) => o.id === payload.orgId)
        if (!org) return prev
        const now = new Date().toISOString()
        const organizations = prev.organizations.map((o) =>
          o.id === payload.orgId
            ? {
                ...o,
                isTrusted: payload.isTrusted,
                trustedGrantedBy: payload.isTrusted ? 'MALAKY Platform Admin' : null,
                trustedGrantedAt: payload.isTrusted ? now : null,
                trustedReason: payload.reason,
              }
            : o,
        )
        const listings = prev.listings.map((l) =>
          l.organizationId === payload.orgId
            ? { ...l, organizationTrusted: payload.isTrusted }
            : l,
        )
        const auditEntry: PlatformAuditLog = {
          id: `aud-${Date.now()}`,
          actorName: 'MALAKY Platform Admin',
          actorRole: 'SUPER_ADMIN',
          action: payload.isTrusted ? 'TRUST_GRANTED' : 'TRUST_REVOKED',
          targetType: 'ORGANIZATION',
          targetId: org.id,
          targetLabel: org.name,
          organizationId: org.id,
          organizationName: org.name,
          reason: payload.reason,
          before: { isTrusted: org.isTrusted },
          after: { isTrusted: payload.isTrusted },
          createdAt: now,
        }
        return {
          ...prev,
          organizations,
          listings,
          auditLogs: [auditEntry, ...prev.auditLogs],
        }
      }),
    [mutateState],
  )

  const toggleFeatured = useCallback(
    (payload: {
      listingId: string
      featured: boolean
      slot?: 'HOMEPAGE_HERO' | 'SEARCH_TOP'
      reason?: string
    }) =>
      mutateState.mutateAsync((prev) => {
        const listing = prev.listings.find((l) => l.id === payload.listingId)
        if (!listing) return prev
        const now = new Date().toISOString()
        const maxOrder = prev.listings.reduce(
          (acc, item) => (item.featuredOrder && item.featuredOrder > acc ? item.featuredOrder : acc),
          0,
        )
        const listings = prev.listings.map((l) =>
          l.id === payload.listingId
            ? {
                ...l,
                isFeatured: payload.featured,
                featuredSlot: payload.featured ? (payload.slot ?? 'SEARCH_TOP') : null,
                featuredOrder: payload.featured ? maxOrder + 1 : null,
                featuredFrom: payload.featured ? now.slice(0, 10) : null,
                featuredTo: payload.featured ? '2027-02-28' : null,
              }
            : l,
        )
        const auditEntry: PlatformAuditLog = {
          id: `aud-${Date.now()}`,
          actorName: 'MALAKY Platform Admin',
          actorRole: 'SUPER_ADMIN',
          action: payload.featured ? 'LISTING_FEATURED' : 'LISTING_UNFEATURED',
          targetType: 'FEATURED',
          targetId: listing.id,
          targetLabel: `${listing.unitNumber} · ${listing.projectName}`,
          organizationId: listing.organizationId,
          organizationName: listing.organizationName,
          reason: payload.reason ?? (payload.featured ? 'Curated for marketplace spotlight.' : 'Removed from spotlight placement.'),
          before: { isFeatured: listing.isFeatured },
          after: { isFeatured: payload.featured },
          createdAt: now,
        }
        return {
          ...prev,
          listings,
          auditLogs: [auditEntry, ...prev.auditLogs],
        }
      }),
    [mutateState],
  )

  const reorderFeatured = useCallback(
    (listingId: string, direction: 'up' | 'down') =>
      mutateState.mutateAsync((prev) => {
        const featured = prev.listings
          .filter((l) => l.isFeatured)
          .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
        const idx = featured.findIndex((l) => l.id === listingId)
        if (idx < 0) return prev
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1
        if (targetIdx < 0 || targetIdx >= featured.length) return prev
        const swapped = [...featured]
        const temp = swapped[idx]
        swapped[idx] = swapped[targetIdx]
        swapped[targetIdx] = temp
        const orderMap = new Map<string, number>()
        swapped.forEach((item, i) => orderMap.set(item.id, i + 1))
        return {
          ...prev,
          listings: prev.listings.map((l) =>
            orderMap.has(l.id) ? { ...l, featuredOrder: orderMap.get(l.id) ?? null } : l,
          ),
        }
      }),
    [mutateState],
  )

  const createAnnouncement = useCallback(
    (payload: Omit<PlatformAnnouncement, 'id' | 'createdBy' | 'createdAt'>) =>
      mutateState.mutateAsync((prev) => {
        const now = new Date().toISOString()
        const notice: PlatformAnnouncement = {
          ...payload,
          id: `ann-${Date.now()}`,
          createdBy: 'MALAKY Platform Admin',
          createdAt: now,
        }
        const auditEntry: PlatformAuditLog = {
          id: `aud-${Date.now()}`,
          actorName: 'MALAKY Platform Admin',
          actorRole: 'SUPER_ADMIN',
          action: 'ANNOUNCEMENT_PUBLISHED',
          targetType: 'ANNOUNCEMENT',
          targetId: notice.id,
          targetLabel: notice.titleEn,
          organizationId: null,
          organizationName: null,
          reason: `Target: ${notice.target} (${notice.severity})`,
          before: null,
          after: { severity: notice.severity, target: notice.target },
          createdAt: now,
        }
        return {
          ...prev,
          announcements: [notice, ...prev.announcements],
          auditLogs: [auditEntry, ...prev.auditLogs],
        }
      }),
    [mutateState],
  )

  const updateSettings = useCallback(
    (updated: Partial<PlatformSettings>) =>
      mutateState.mutateAsync((prev) => {
        const now = new Date().toISOString()
        const nextSettings = { ...prev.settings, ...updated }
        const auditEntry: PlatformAuditLog = {
          id: `aud-${Date.now()}`,
          actorName: 'MALAKY Platform Admin',
          actorRole: 'SUPER_ADMIN',
          action: 'PLATFORM_SETTINGS_UPDATED',
          targetType: 'SETTINGS',
          targetId: 'platform-defaults',
          targetLabel: 'Platform Defaults',
          organizationId: null,
          organizationName: null,
          reason: 'Updated platform configuration and moderation guidelines.',
          before: { maintenanceEnabled: prev.settings.maintenanceEnabled, slaTargetHours: prev.settings.slaTargetHours },
          after: { maintenanceEnabled: nextSettings.maintenanceEnabled, slaTargetHours: nextSettings.slaTargetHours },
          createdAt: now,
        }
        return {
          ...prev,
          settings: nextSettings,
          auditLogs: [auditEntry, ...prev.auditLogs],
        }
      }),
    [mutateState],
  )

  const pendingReviewsCount = state.listings.filter(
    (l) => l.status === 'PENDING_REVIEW' || l.status === 'APPEALED',
  ).length

  return {
    ...state,
    pendingReviewsCount,
    isLoading: query.isLoading,
    isMutating: mutateState.isPending,
    decideListing,
    updateOrgTrust,
    toggleFeatured,
    reorderFeatured,
    createAnnouncement,
    updateSettings,
  }
}
