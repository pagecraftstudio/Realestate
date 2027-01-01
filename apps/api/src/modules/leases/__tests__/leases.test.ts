import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../lib/prisma.js', () => ({ prisma: {} }))

import { leaseSchema, noticeBy, schedule } from '../leases.service.js'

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
