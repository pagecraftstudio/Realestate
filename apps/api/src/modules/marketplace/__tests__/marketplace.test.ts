import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  marketplaceProfile: { findUnique: vi.fn() },
  lead: { findFirst: vi.fn(), create: vi.fn() },
  leadActivity: { create: vi.fn() },
  notification: { create: vi.fn() },
  user: { findFirst: vi.fn() },
  marketplaceListing: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), upsert: vi.fn() },
  unit: { findFirst: vi.fn() },
  organization: { findUniqueOrThrow: vi.fn() },
  auditLog: { create: vi.fn() },
}))
vi.mock('../../../lib/prisma.js', () => ({ prisma: db }))

import { inquire, inquirySchema, platformOrgSchema, profileSchema, publicListings, submit } from '../marketplace.service.js'

const actor = { userId: 'u1', organizationId: 'o1', role: 'COMPANY_ADMIN' } as never
const unit = {
  unitType: 'APARTMENT', status: 'AVAILABLE', price: 100, area: 90, builtUpArea: null, bedrooms: 2, imageUrls: [],
  project: { name: 'Palm', city: 'Cairo' },
}
const member = (over = {}) => ({ participation: 'ACTIVE', trusted: false, suspended: false, ...over })
const status = () => db.marketplaceListing.upsert.mock.calls[0]![0].create.status

beforeEach(() => {
  vi.resetAllMocks()
  db.unit.findFirst.mockResolvedValue(unit)
  db.organization.findUniqueOrThrow.mockResolvedValue({ currency: 'EGP' })
  db.marketplaceProfile.findUnique.mockResolvedValue(member())
})

describe('marketplace rules', () => {
  it('needs opt-in first', async () => {
    db.marketplaceProfile.findUnique.mockResolvedValue(null)
    await expect(submit(actor, 'x')).rejects.toMatchObject({ statusCode: 409 })
    expect(db.marketplaceListing.upsert).not.toHaveBeenCalled()
  })

  it('sends a normal company to review and publishes a trusted one', async () => {
    await submit(actor, 'x')
    expect(status()).toBe('PENDING_REVIEW')
    db.marketplaceListing.upsert.mockClear()
    db.marketplaceProfile.findUnique.mockResolvedValue(member({ trusted: true }))
    await submit(actor, 'x')
    expect(status()).toBe('PUBLISHED')
  })

  it('does not let a trusted company skip review after MALAKY acted, or lift a suspension', async () => {
    db.marketplaceProfile.findUnique.mockResolvedValue(member({ trusted: true }))
    db.marketplaceListing.findFirst.mockResolvedValue({ status: 'DRAFT', reviewRequired: true })
    await submit(actor, 'x')
    expect(status()).toBe('PENDING_REVIEW')
    db.marketplaceListing.findFirst.mockResolvedValue({ status: 'SUSPENDED' })
    await expect(submit(actor, 'x')).rejects.toMatchObject({ statusCode: 403 })
  })

  it('never lets a company set its own trust', () => {
    expect(profileSchema.safeParse({ trusted: true }).success).toBe(false)
    expect(profileSchema.safeParse({ trustStatus: 'TRUSTED' }).success).toBe(false)
  })

  it('shows the public only published, available, participating listings', async () => {
    db.marketplaceListing.findMany.mockResolvedValue([])
    db.marketplaceListing.count.mockResolvedValue(0)
    await publicListings(1)
    expect(db.marketplaceListing.findMany.mock.calls[0]![0].where).toEqual({
      status: 'PUBLISHED',
      unit: { status: 'AVAILABLE' },
      organization: { marketplaceProfile: { is: { participation: 'ACTIVE', suspended: false } } },
    })
  })
})

describe('public side', () => {
  const inquiry = inquirySchema.parse({ name: 'Sara', phone: '+20 100 123 4567', message: 'Is it still open?' })
  const found = { organizationId: 'o1', snapshot: { projectName: 'Palm' }, unit: { unitNumber: 'A1' }, organization: { settings: { sales: {} } } }

  it('shows only the allowed fields', async () => {
    db.marketplaceListing.findMany.mockResolvedValue([{
      id: 'l1', publishedAt: new Date(), snapshot: { projectName: 'Palm' },
      organization: { slug: 's', name: 'Co', marketplaceProfile: { trusted: false, details: { displayName: 'Co', secret: 'x' } } },
    }])
    db.marketplaceListing.count.mockResolvedValue(1)
    const [row] = (await publicListings(1)).data
    expect(Object.keys(row!).sort()).toEqual(['company', 'id', 'projectName', 'publishedAt'])
    expect(Object.keys(row!.company).sort()).toEqual(['bio', 'bioAr', 'cities', 'email', 'name', 'nameAr', 'phone', 'slug', 'trusted'])
    const select = db.marketplaceListing.findMany.mock.calls[0]![0].select
    expect(Object.keys(select).sort()).toEqual(['id', 'organization', 'publishedAt', 'snapshot'])
  })

  it('refuses an inquiry on a hidden listing', async () => {
    db.marketplaceListing.findFirst.mockResolvedValue(null)
    await expect(inquire('l1', inquiry)).rejects.toMatchObject({ statusCode: 404 })
    expect(db.lead.create).not.toHaveBeenCalled()
  })

  it('adds to a known lead without changing it', async () => {
    db.marketplaceListing.findFirst.mockResolvedValue(found)
    db.lead.findFirst.mockResolvedValue({ id: 'lead1', assignedAgentId: 'a1' })
    await inquire('l1', inquiry)
    expect(db.lead.findFirst.mock.calls[0]![0].where.organizationId).toBe('o1')
    expect(db.lead.create).not.toHaveBeenCalled()
    expect(db.leadActivity.create.mock.calls[0]![0].data).toMatchObject({ leadId: 'lead1', actorId: 'a1', organizationId: 'o1' })
  })

  it('drops bot submissions', async () => {
    await inquire('l1', { ...inquiry, website: 'spam' })
    expect(db.marketplaceListing.findFirst).not.toHaveBeenCalled()
  })

  it('takes a domain only from MALAKY', () => {
    expect(profileSchema.safeParse({ domain: 'a.com' }).success).toBe(false)
    expect(platformOrgSchema.safeParse({ domain: 'https://a.com/x' }).success).toBe(false)
    expect(platformOrgSchema.parse({ domain: 'Homes.Example.com' }).domain).toBe('homes.example.com')
  })
})
