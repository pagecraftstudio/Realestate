import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  deal: { findFirst: vi.fn() },
  lease: { findFirst: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
  rentDue: { updateMany: vi.fn() },
  auditLog: { create: vi.fn() },
  $transaction: vi.fn(),
}))
vi.mock('../../../lib/prisma.js', () => ({ prisma: db }))

import { closeLeases, createLease, endLease, leaseSchema, noticeBy, payRent, runningLeases, schedule } from '../leases.service.js'

const day = (d: Date) => d.toISOString().slice(0, 10)

describe('leases', () => {
  it('schedules rent and ends the day before the next period', () => {
    const year = schedule('2027-01-01', 12, 'QUARTERLY')
    expect(year.dates.map(day)).toEqual(['2027-01-01', '2027-04-01', '2027-07-01', '2027-10-01'])
    expect(day(year.endDate)).toBe('2027-12-31')
    expect(day(schedule('2027-01-31', 1, 'MONTHLY').endDate)).toBe('2027-02-27')
    expect(day(noticeBy({ endDate: year.endDate, noticeDays: 90 }))).toBe('2027-10-02')
  })

  it('refuses a length that does not fit the payment period', () => {
    const lease = { tenantId: 't', startDate: '2027-01-01', months: 10, frequency: 'QUARTERLY', rent: '5000' }
    expect(leaseSchema.safeParse(lease).success).toBe(false)
    expect(leaseSchema.safeParse({ ...lease, months: 9 }).success).toBe(true)
    expect(leaseSchema.safeParse({ ...lease, months: 9, startDate: '2027-02-30' }).success).toBe(false)
  })
})

const actor = { id: 'u1', userId: 'u1', organizationId: 'o1', role: 'COMPANY_ADMIN' } as never

describe('lease changes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    db.$transaction.mockImplementation((run: (tx: typeof db) => unknown) => run(db))
  })

  it('does not lease another company\u2019s deal', async () => {
    db.deal.findFirst.mockResolvedValue(null)
    await expect(createLease(actor, 'd1', {} as never)).rejects.toMatchObject({ statusCode: 404 })
    expect(db.deal.findFirst.mock.calls[0]![0].where).toMatchObject({ id: 'd1', organizationId: 'o1' })
  })

  it('records one rent payment only, inside the company', async () => {
    db.rentDue.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 })
    await payRent(actor, 'r1', { method: 'CASH', reference: '' })
    await expect(payRent(actor, 'r1', { method: 'CASH', reference: '' })).rejects.toMatchObject({ statusCode: 409 })
    expect(db.rentDue.updateMany.mock.calls[0]![0].where).toMatchObject({ organizationId: 'o1', paidAt: null })
  })

  it('cancels only the rent after the last day', async () => {
    db.lease.findFirst.mockResolvedValue({ startDate: new Date('2027-01-01'), endDate: new Date('2027-12-31') })
    db.lease.updateMany.mockResolvedValue({ count: 1 })
    await endLease(actor, 'l1', '2027-06-30')
    expect(db.rentDue.updateMany.mock.calls[0]![0].where).toMatchObject({ leaseId: 'l1', paidAt: null, dueDate: { gt: new Date('2027-06-30') } })
  })

  it('keeps ended leases with time left or unpaid rent on the list', async () => {
    db.lease.findMany.mockResolvedValue([])
    await runningLeases(actor)
    expect(db.lease.findMany.mock.calls[0]![0].where.OR).toHaveLength(3)
  })

  it('ends the leases of a cancelled sale', async () => {
    await closeLeases(db as never, 'o1', 'd1')
    expect(db.rentDue.updateMany.mock.calls[0]![0].where).toMatchObject({ organizationId: 'o1', lease: { dealId: 'd1' }, paidAt: null })
    expect(db.lease.updateMany.mock.calls[0]![0].where).toMatchObject({ organizationId: 'o1', dealId: 'd1' })
  })
})
