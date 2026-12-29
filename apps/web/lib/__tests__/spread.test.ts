import { describe, expect, it } from 'vitest'
import { spreadPreview } from '../spread'

const open = ['a', 'b', 'c'].map((id, n) => ({ id, installmentNumber: n + 1, dueDate: '2027-01-01', remainingAmount: 0.1 + 100 }))

describe('spreadPreview', () => {
  it('takes the chosen installment first and keeps the remainder', () => {
    const r = spreadPreview(open, 150.1, 'b')
    expect(r.parts.map((p) => [p.id, p.amount])).toEqual([['b', 100.1], ['a', 50]])
    expect(r.left).toBe(0)
    expect(spreadPreview(open, 301).left).toBe(0.7)
  })
})
