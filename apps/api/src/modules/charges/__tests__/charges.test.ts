import { Prisma } from '@prisma/client'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../lib/prisma.js', () => ({ prisma: {} }))

import { chargeAmount, dueDates, typeSchema } from '../charges.service.js'

const D = (v: string) => new Prisma.Decimal(v)
const day = (d: Date) => d.toISOString().slice(0, 10)

describe('unit charges', () => {
  it('calculates each method exactly', () => {
    expect(chargeAmount({ method: 'FIXED', value: D('5000') }, null, D('1')).toString()).toBe('5000')
    expect(chargeAmount({ method: 'PER_METER', value: D('33.33') }, D('120.5'), D('1')).toString()).toBe('4016.27')
    expect(chargeAmount({ method: 'PERCENT', value: D('8') }, null, D('2500000.50')).toString()).toBe('200000.04')
    expect(() => chargeAmount({ method: 'PER_METER', value: D('10') }, null, D('1'))).toThrow('no area')
  })

  it('repeats at month ends without spilling over', () => {
    expect(dueDates('2027-01-31', 'MONTHLY', 3).map(day)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31'])
    expect(dueDates('2027-03-01', 'ONCE', 12)).toHaveLength(1)
  })

  it('rejects impossible charge types', () => {
    const type = { name: 'Fee', method: 'PERCENT', value: '101', frequency: 'ONCE' }
    expect(typeSchema.safeParse(type).success).toBe(false)
    expect(typeSchema.safeParse({ ...type, value: '8' }).success).toBe(true)
    expect(typeSchema.safeParse({ ...type, value: '0' }).success).toBe(false)
  })
})
