import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { salesRules } from '../../lib/sales-rules.js'
import { autoAssign } from '../leads/leads.assignment.js'
import type { AuthUser } from '../../types/auth.js'

const text = (max: number) => z.string().trim().max(max)
// trusted and suspended are deliberately absent: only MALAKY sets them.
export const profileSchema = z.object({
  participationStatus: z.enum(['ACTIVE', 'PAUSED', 'WITHDRAWN']),
  displayName: text(200), displayNameAr: text(200), bio: text(2000), bioAr: text(2000),
  publicEmail: z.union([z.literal(''), z.string().trim().email().max(200)]),
  publicPhone: text(40),
  operatingCities: z.array(text(80)).max(30),
}).partial().strict()
export const moderateSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT', 'CHANGES', 'SUSPEND']),
  notes: text(1000).default(''),
})
// The website address is set by MALAKY only: a company cannot claim a domain it does not own.
const domain = z.string().trim().toLowerCase().max(253).regex(/^([a-z0-9-]+\.)+[a-z]{2,}$/, 'Enter a domain like homes.example.com')
export const platformOrgSchema = z.object({ trusted: z.boolean(), suspended: z.boolean(), domain: domain.nullable() }).partial().strict()
export const inquirySchema = z.object({
  name: text(200).min(2),
  phone: text(40).regex(/^\+?[\d\s()-]{8,}$/, 'Enter a phone number'),
  email: z.union([z.literal(''), z.string().trim().email().max(200)]).default(''),
  message: text(1000).min(5),
  preferredDate: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).default(''),
  website: z.string().max(200).default(''), // hidden field: only bots fill it
})
export const publicQuery = z.object({ page: z.coerce.number().int().min(1).max(500).default(1) })

class MarketplaceError extends Error {
  constructor(message: string, readonly statusCode: number) { super(message); this.name = 'MarketplaceError' }
}

const NEEDS_ROOMS = ['APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE']

export async function getProfile(actor: AuthUser) {
  const [row, org] = await Promise.all([
    prisma.marketplaceProfile.findUnique({ where: { organizationId: actor.organizationId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: actor.organizationId }, select: { name: true } }),
  ])
  const d = (row?.details ?? {}) as Record<string, unknown>
  return {
    displayName: org.name, displayNameAr: '', bio: '', bioAr: '', publicEmail: '', publicPhone: '', operatingCities: [],
    ...d,
    participationStatus: row?.participation ?? 'NOT_ENROLLED',
    trustStatus: row?.trusted ? 'TRUSTED' : 'STANDARD',
    suspended: row?.suspended ?? false,
    activatedAt: row?.enrolledAt ?? null,
    verifiedAt: row?.trustedAt ?? null,
    verifiedBy: row?.trusted ? 'MALAKY' : null,
  }
}

export async function saveProfile(actor: AuthUser, input: z.infer<typeof profileSchema>) {
  const { participationStatus, ...details } = input
  const organizationId = actor.organizationId
  const current = await prisma.marketplaceProfile.findUnique({ where: { organizationId } })
  const joining = participationStatus === 'ACTIVE' && !current?.enrolledAt
  const data = {
    details: { ...(current?.details as object | undefined), ...details },
    ...(participationStatus && { participation: participationStatus }),
    ...(joining && { enrolledAt: new Date(), enrolledById: actor.userId }),
  }
  // Joining publishes nothing: every unit still has to be submitted.
  await prisma.marketplaceProfile.upsert({ where: { organizationId }, create: { organizationId, ...data }, update: data })
  await writeAudit(prisma, actor, 'UPDATE', 'marketplace-profile', organizationId, undefined, input)
  return getProfile(actor)
}

const unitFields = {
  id: true, unitNumber: true, unitType: true, propertyType: true, status: true, price: true, area: true, builtUpArea: true,
  bedrooms: true, bathrooms: true, parking: true, finishing: true, imageUrls: true, projectId: true,
  project: { select: { name: true, city: true } },
} satisfies Prisma.UnitSelect

type Unit = Prisma.UnitGetPayload<{ select: typeof unitFields }>

/** Only what the public may see. Nothing else of the unit or project ever leaves. */
export function snapshotOf(unit: Unit, currency: string) {
  return {
    projectName: unit.project.name,
    city: unit.project.city ?? null,
    unitType: unit.unitType,
    propertyType: unit.propertyType,
    finishing: unit.finishing,
    price: Number(unit.price),
    currency,
    area: Number(unit.builtUpArea ?? unit.area ?? 0),
    bedrooms: unit.bedrooms ?? 0,
    bathrooms: unit.bathrooms ?? 0,
    parking: unit.parking ?? 0,
    images: unit.imageUrls.filter((u) => u.startsWith('https://')).slice(0, 20),
  }
}

export function missingForListing(unit: Unit): string[] {
  const missing: string[] = []
  if (unit.status !== 'AVAILABLE') missing.push('the unit must be available')
  if (!(Number(unit.price) > 0)) missing.push('a price')
  if (!(Number(unit.builtUpArea ?? unit.area ?? 0) > 0)) missing.push('an area')
  if (NEEDS_ROOMS.includes(unit.unitType) && !unit.bedrooms) missing.push('the number of bedrooms')
  return missing
}

export async function submit(actor: AuthUser, unitId: string) {
  const { organizationId } = actor
  const [profile, unit, org, current] = await Promise.all([
    prisma.marketplaceProfile.findUnique({ where: { organizationId } }),
    prisma.unit.findFirst({ where: { id: unitId, organizationId }, select: unitFields }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { currency: true } }),
    prisma.marketplaceListing.findFirst({ where: { unitId, organizationId } }),
  ])
  if (!unit) throw new MarketplaceError('Unit not found', 404)
  if (profile?.participation !== 'ACTIVE') throw new MarketplaceError('Turn on marketplace participation first', 409)
  if (profile.suspended) throw new MarketplaceError('Marketplace publishing is suspended for this company', 403)
  if (current?.status === 'SUSPENDED') throw new MarketplaceError('MALAKY suspended this listing', 403)
  const missing = missingForListing(unit)
  if (missing.length) throw new MarketplaceError(`This unit cannot be listed. It needs: ${missing.join(', ')}.`, 409)

  const direct = profile.trusted && !current?.reviewRequired
  const now = new Date()
  const data = {
    status: direct ? 'PUBLISHED' : 'PENDING_REVIEW',
    snapshot: snapshotOf(unit, org.currency),
    feedback: null,
    submittedAt: now,
    publishedAt: direct ? now : null,
  }
  await prisma.marketplaceListing.upsert({ where: { unitId }, create: { organizationId, unitId, ...data }, update: data })
  await writeAudit(prisma, actor, 'UPDATE', 'marketplace-listing', unitId, undefined, { status: data.status })
  return { status: data.status }
}

export async function unpublish(actor: AuthUser, unitId: string) {
  // A suspended listing stays suspended: withdrawing and resubmitting must not undo MALAKY's decision.
  const { count } = await prisma.marketplaceListing.updateMany({
    where: { unitId, organizationId: actor.organizationId, status: { not: 'SUSPENDED' } },
    data: { status: 'DRAFT', publishedAt: null },
  })
  if (!count) throw new MarketplaceError('This listing cannot be withdrawn', 409)
  await writeAudit(prisma, actor, 'UPDATE', 'marketplace-listing', unitId, undefined, { status: 'DRAFT' })
}

type Snapshot = ReturnType<typeof snapshotOf>

export async function companyListings(actor: AuthUser) {
  const rows = await prisma.marketplaceListing.findMany({
    where: { organizationId: actor.organizationId },
    orderBy: { submittedAt: 'desc' },
    include: { unit: { select: { unitNumber: true, projectId: true } } },
  })
  return rows.map((r) => {
    const s = r.snapshot as Snapshot
    return {
      id: r.id, unitId: r.unitId, unitNumber: r.unit.unitNumber, projectId: r.unit.projectId,
      projectName: s.projectName, propertyType: s.unitType, bedrooms: s.bedrooms, bathrooms: s.bathrooms,
      area: s.area, price: s.price, currency: s.currency, status: r.status,
      coverImageUrl: s.images[0], imagesCount: s.images.length, submittedAt: r.submittedAt, publishedAt: r.publishedAt,
      ...(r.feedback && { moderationFeedback: { notes: r.feedback, moderatedAt: r.moderatedAt, moderatedBy: 'MALAKY' } }),
      viewsCount: 0, inquiriesCount: 0, // not tracked yet
    }
  })
}

/** The one rule for what the public can see. A unit that stops being available drops out by itself. */
const visible: Prisma.MarketplaceListingWhereInput = {
  status: 'PUBLISHED',
  unit: { status: 'AVAILABLE' },
  organization: { marketplaceProfile: { is: { participation: 'ACTIVE', suspended: false } } },
}
const publicSelect = {
  id: true, snapshot: true, publishedAt: true,
  organization: { select: { slug: true, name: true, marketplaceProfile: { select: { details: true, trusted: true } } } },
} satisfies Prisma.MarketplaceListingSelect

function toPublic(r: Prisma.MarketplaceListingGetPayload<{ select: typeof publicSelect }>) {
  const d = (r.organization.marketplaceProfile?.details ?? {}) as Record<string, string | undefined>
  return {
    id: r.id,
    publishedAt: r.publishedAt,
    ...(r.snapshot as Snapshot),
    company: {
      slug: r.organization.slug, name: d['displayName'] || r.organization.name, nameAr: d['displayNameAr'] ?? '',
      phone: d['publicPhone'] ?? '', email: d['publicEmail'] ?? '',
      bio: d['bio'] ?? '', bioAr: d['bioAr'] ?? '',
      cities: (d['operatingCities'] as unknown as string[] | undefined) ?? [],
      trusted: r.organization.marketplaceProfile?.trusted ?? false,
    },
  }
}

export async function publicListings(page: number) {
  const [rows, total] = await Promise.all([
    prisma.marketplaceListing.findMany({ where: visible, orderBy: { publishedAt: 'desc' }, skip: (page - 1) * 24, take: 24, select: publicSelect }),
    prisma.marketplaceListing.count({ where: visible }),
  ])
  return { data: rows.map(toPublic), total, page }
}

export async function publicListing(id: string) {
  const row = await prisma.marketplaceListing.findFirst({ where: { ...visible, id }, select: publicSelect })
  if (!row) throw new MarketplaceError('Listing not found', 404)
  return toPublic(row)
}

/** A visitor's question becomes a lead of the company that published the unit. The answer never says whether we knew them. */
export async function inquire(listingId: string, input: z.infer<typeof inquirySchema>) {
  if (input.website) return
  const listing = await prisma.marketplaceListing.findFirst({
    where: { ...visible, id: listingId },
    select: { organizationId: true, snapshot: true, unit: { select: { unitNumber: true } }, organization: { select: { settings: true } } },
  })
  if (!listing) throw new MarketplaceError('Listing not found', 404)
  const { organizationId } = listing
  const { projectName } = listing.snapshot as Snapshot
  const phone = input.phone.replace(/[^\d+]/g, '')
  // shortcut: matches the last 9 digits of the stored text; a number saved with spaces makes a second lead
  const tail = phone.slice(-9)
  let lead = await prisma.lead.findFirst({
    where: { organizationId, isArchived: false, OR: [{ phone: { endsWith: tail } }, { whatsapp: { endsWith: tail } }] },
    select: { id: true, assignedAgentId: true },
  })
  if (!lead) {
    const rule = salesRules(listing.organization.settings).leadAssignment
    const assignedAgentId = rule === 'OFF' ? undefined : (await autoAssign(organizationId, rule, undefined)) ?? undefined
    lead = await prisma.lead.create({
      data: { organizationId, fullName: input.name, phone, email: input.email || undefined, source: 'PROPERTY_PORTAL', assignedAgentId },
      select: { id: true, assignedAgentId: true },
    })
  }
  const to = lead.assignedAgentId ?? (await prisma.user.findFirst({
    where: { organizationId, status: 'ACTIVE', role: 'COMPANY_ADMIN' }, orderBy: { createdAt: 'asc' }, select: { id: true },
  }))?.id
  if (!to) return
  const note = [
    `Marketplace inquiry, not verified: ${projectName}, unit ${listing.unit.unitNumber}.`,
    `${input.name}, ${phone}${input.email ? `, ${input.email}` : ''}.`,
    input.preferredDate && `Wants to view on ${input.preferredDate}.`,
    input.message,
  ].filter(Boolean).join('\n')
  // The timeline needs a staff author: the agent who has to answer.
  await prisma.leadActivity.create({ data: { leadId: lead.id, organizationId, actorId: to, type: 'NOTE', payload: { note } } })
  await prisma.notification.create({ data: { organizationId, userId: to, type: 'SYSTEM', title: 'New marketplace inquiry', body: note, payload: { leadId: lead.id } } })
}

/** The company whose own web address this is, if its public page may be shown. */
export async function companySite(host: string) {
  const row = await prisma.marketplaceProfile.findFirst({
    where: { domain: host.toLowerCase().split(':')[0]!.replace(/^www\./, ''), participation: 'ACTIVE', suspended: false },
    select: { organization: { select: { slug: true } } },
  })
  return row?.organization.slug ?? null
}

// ─── MALAKY Studio ───────────────────────────────────────────────────────────

export const queue = (status: string) =>
  prisma.marketplaceListing.findMany({
    where: { status }, orderBy: { submittedAt: 'asc' }, take: 200,
    select: { id: true, status: true, snapshot: true, feedback: true, submittedAt: true, organization: { select: { id: true, name: true } } },
  })

const DECISIONS = { APPROVE: 'PUBLISHED', REJECT: 'REJECTED', CHANGES: 'RESUBMISSION_REQUIRED', SUSPEND: 'SUSPENDED' } as const

export async function moderate(actor: AuthUser, id: string, input: z.infer<typeof moderateSchema>) {
  const listing = await prisma.marketplaceListing.findUnique({ where: { id } })
  if (!listing) throw new MarketplaceError('Listing not found', 404)
  if (input.decision !== 'APPROVE' && !input.notes) throw new MarketplaceError('Say why, so the company can act on it', 400)
  const approve = input.decision === 'APPROVE'
  // Approve only what is waiting (or lift a suspension): a withdrawn draft must not be published for the company.
  const from = approve ? ['PENDING_REVIEW', 'SUSPENDED'] : ['PENDING_REVIEW', 'PUBLISHED', 'DRAFT']
  const { count } = await prisma.marketplaceListing.updateMany({
    // submittedAt guards against approving a version the moderator did not see.
    where: { id, status: { in: from }, submittedAt: listing.submittedAt },
    data: {
      status: DECISIONS[input.decision], reviewRequired: !approve, feedback: input.notes || null,
      publishedAt: approve ? new Date() : null, moderatedAt: new Date(), moderatedById: actor.userId,
    },
  })
  if (!count) throw new MarketplaceError('This listing changed. Reload and try again.', 409)
  // Recorded under the company it affects.
  await writeAudit(prisma, { ...actor, organizationId: listing.organizationId }, 'UPDATE', 'marketplace-moderation', id, undefined, input)
}

export async function setCompany(actor: AuthUser, organizationId: string, input: z.infer<typeof platformOrgSchema>) {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { id: true } })
  if (!org) throw new MarketplaceError('Company not found', 404)
  const data = { ...input, ...(input.trusted !== undefined && { trustedAt: input.trusted ? new Date() : null }) }
  if (data.domain) data.domain = data.domain.replace(/^www\./, '')
  if (data.domain && await prisma.marketplaceProfile.findFirst({ where: { domain: data.domain, organizationId: { not: organizationId } } })) {
    throw new MarketplaceError('Another company uses this domain', 409)
  }
  await prisma.marketplaceProfile.upsert({ where: { organizationId }, create: { organizationId, ...data }, update: data })
  await writeAudit(prisma, { ...actor, organizationId }, 'UPDATE', 'marketplace-company', organizationId, undefined, input)
}

export const companies = () =>
  prisma.marketplaceProfile.findMany({
    where: { participation: { not: 'NOT_ENROLLED' } }, take: 500,
    select: { participation: true, trusted: true, suspended: true, domain: true, organization: { select: { id: true, name: true } } },
  })
