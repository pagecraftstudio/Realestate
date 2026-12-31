import { describe, expect, it } from 'vitest'
import { afterDownPayment } from './templates.service.js'

describe('afterDownPayment', () => {
  const rows = [{ amount: 200 }, { amount: 150 }, { amount: 200 }]
  it('drops only the first row that is the down payment', () => {
    expect(afterDownPayment(rows, 200)).toEqual([{ amount: 150 }, { amount: 200 }])
  })
  it('keeps everything when the plan has no down payment', () => {
    expect(afterDownPayment(rows, 0)).toEqual(rows)
    expect(afterDownPayment(rows, undefined)).toEqual(rows)
  })
})
