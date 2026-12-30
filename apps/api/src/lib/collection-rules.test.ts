import { describe, expect, it } from 'vitest'
import { collectionRules, lateFee } from './collection-rules.js'

describe('late fee', () => {
  const rules = (c: object) => collectionRules({ collections: c })
  it('is off by default, waits for the grace days, and counts started months', () => {
    expect(lateFee(collectionRules(null), 1000, 90)).toBe(0)
    const monthly = rules({ graceDays: 5, lateFeeType: 'PERCENT_PER_MONTH', lateFeeValue: 2 })
    expect(lateFee(monthly, 1000, 5)).toBe(0)
    expect(lateFee(monthly, 1000, 6)).toBe(20)
    expect(lateFee(monthly, 1000, 31)).toBe(40)
    expect(lateFee(rules({ lateFeeType: 'FIXED', lateFeeValue: 150 }), 1000, 200)).toBe(150)
  })
})
