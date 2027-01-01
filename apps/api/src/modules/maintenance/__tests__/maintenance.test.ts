import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  portalLink: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
  deal: { findFirst: vi.fn() },
  maintenanceRequest: { count: vi.fn(), create: vi.fn() },
}))
vi.mock('../../../lib/prisma.js', () => ({ prisma: db }))

import { requestMaintenance } from '../../portal/portal.service.js'

const send = () => requestMaintenance('t'.repeat(40), '123456', 'D-1', 'Leaking tap')

beforeEach(() => {
  vi.resetAllMocks()
  db.portalLink.findUnique.mockResolvedValue({ id: 'l', organizationId: 'o1', customerId: 'c1', customer: { idNumber: '00123456' } })
  db.portalLink.updateMany.mockResolvedValue({ count: 1 })
  db.deal.findFirst.mockResolvedValue({ id: 'd1' })
  db.maintenanceRequest.count.mockResolvedValue(0)
})

describe('buyer maintenance request', () => {
  it('is limited to the buyer’s own delivered unit', async () => {
    await send()
    expect(db.deal.findFirst.mock.calls[0]![0].where).toMatchObject({ organizationId: 'o1', customerId: 'c1', handover: { is: { handedOverAt: { not: null } } } })
    expect(db.maintenanceRequest.create).toHaveBeenCalledWith({ data: { organizationId: 'o1', dealId: 'd1', description: 'Leaking tap' } })
  })

  it('refuses another unit and too many open requests', async () => {
    db.deal.findFirst.mockResolvedValue(null)
    await expect(send()).rejects.toMatchObject({ statusCode: 404 })
    db.deal.findFirst.mockResolvedValue({ id: 'd1' })
    db.maintenanceRequest.count.mockResolvedValue(10)
    await expect(send()).rejects.toMatchObject({ statusCode: 409 })
    expect(db.maintenanceRequest.create).not.toHaveBeenCalled()
  })
})

describe('work order fields', () => {
  it('accepts a real date and money, and refuses the rest', async () => {
    const { vendorsSchema, updateSchema } = await import('../maintenance.routes.js')
    const base = { status: 'OPEN', vendor: 'Ali', reply: '' }
    expect(updateSchema.safeParse({ ...base, visitOn: '2027-02-28', cost: '150.50' }).success).toBe(true)
    expect(updateSchema.safeParse({ ...base, visitOn: '2027-02-30' }).success).toBe(false)
    expect(updateSchema.safeParse({ ...base, cost: '-1' }).success).toBe(false)
    expect(vendorsSchema.safeParse([{ name: 'A', phone: '', trade: '' }]).success).toBe(false)
  })
})
