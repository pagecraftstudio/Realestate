import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  organization: { findUniqueOrThrow: vi.fn() },
  deal: { findFirstOrThrow: vi.fn(), updateMany: vi.fn() },
  payment: { updateMany: vi.fn() },
  ownerRequest: { updateMany: vi.fn() },
  unitTransfer: { findFirst: vi.fn(), updateMany: vi.fn() },
  auditLog: { create: vi.fn() },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
}))
vi.mock('../../../lib/prisma.js', () => ({ prisma: db }))

import { decide } from '../transfers.service.js'

const D = (v: number) => new Prisma.Decimal(v)
const actor = { userId: 'u1', organizationId: 'o1', role: 'COMPANY_ADMIN' } as never
const clean = {
  status: 'COMPLETED', netSaleValue: D(1000), payments: [{ amount: D(300) }], refunds: [],
  paymentPlan: { installments: [] }, unitCharges: [], cheques: [], rescheduleRequests: [],
}
const approve = { approve: true, feeReference: 'R-1' }

beforeEach(() => {
  vi.resetAllMocks()
  db.$transaction.mockImplementation((run: (tx: typeof db) => unknown) => run(db))
  db.organization.findUniqueOrThrow.mockResolvedValue({ settings: { transfer: { minPaidPct: 30, feeValue: '2' } } })
  db.unitTransfer.findFirst.mockResolvedValue({ dealId: 'd1', fromCustomerId: 'a', toCustomerId: 'b', fee: D(20) })
  db.deal.findFirstOrThrow.mockResolvedValue(clean)
  db.deal.updateMany.mockResolvedValue({ count: 1 })
  db.unitTransfer.updateMany.mockResolvedValue({ count: 1 })
})

describe('approving a transfer', () => {
  it('moves the deal from the old buyer to the new one', async () => {
    await decide(actor, 't1', approve)
    expect(db.deal.updateMany).toHaveBeenCalledWith({ where: { id: 'd1', organizationId: 'o1', customerId: 'a' }, data: { customerId: 'b' } })
  })

  it.each([
    ['too little paid', { payments: [{ amount: D(299.99) }] }],
    ['a refund drops it below the minimum', { refunds: [{ amount: D(1) }] }],
    ['an overdue installment', { paymentPlan: { installments: [{ id: 'i' }] } }],
    ['the old buyer’s cheques are still held', { cheques: [{ id: 'c' }] }],
  ])('refuses when %s', async (_name, change) => {
    db.deal.findFirstOrThrow.mockResolvedValue({ ...clean, ...change })
    await expect(decide(actor, 't1', approve)).rejects.toMatchObject({ statusCode: 409 })
    expect(db.deal.updateMany).not.toHaveBeenCalled()
  })

  it('needs the fee receipt, and can always be rejected', async () => {
    await expect(decide(actor, 't1', { approve: true, feeReference: '' })).rejects.toMatchObject({ statusCode: 409 })
    await decide(actor, 't1', { approve: false, feeReference: '' })
    expect(db.deal.updateMany).not.toHaveBeenCalled()
  })
})
