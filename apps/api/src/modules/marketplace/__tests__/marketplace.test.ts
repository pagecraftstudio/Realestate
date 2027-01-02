import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  marketplaceProfile: { findUnique: vi.fn() },
  marketplaceListing: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), upsert: vi.fn() },
  unit: { findFirst: vi.fn() },
  organization: { findUniqueOrThrow: vi.fn() },
  auditLog: { create: vi.fn() },
}))
vi.mock('../../../lib/prisma.js', () => ({ prisma: db }))

import { profileSchema, publicListings, submit } from '../marketplace.service.js'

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
