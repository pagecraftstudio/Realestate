import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  deal: { findFirst: vi.fn() },
  handover: { upsert: vi.fn(), findFirstOrThrow: vi.fn(), updateMany: vi.fn() },
  handoverDefect: { count: vi.fn(), updateMany: vi.fn() },
  auditLog: { create: vi.fn() },
  $transaction: vi.fn(),
}))
vi.mock('../../../lib/prisma.js', () => ({ prisma: db }))

import { CHECKLIST, completeHandover, setDefectFixed } from '../handover.service.js'

const actor = { id: 'u1', userId: 'u1', organizationId: 'o1', role: 'COMPANY_ADMIN' } as never
const input = { receivedBy: 'Mona', keysCount: 3, acceptOpenDefects: false }

beforeEach(() => {
  vi.resetAllMocks()
  db.$transaction.mockImplementation((run: (tx: typeof db) => unknown) => run(db))
  db.deal.findFirst.mockResolvedValue({ id: 'd1', status: 'COMPLETED' })
  db.handover.findFirstOrThrow.mockResolvedValue({ checked: [...CHECKLIST] })
  db.handover.updateMany.mockResolvedValue({ count: 1 })
  db.handoverDefect.count.mockResolvedValue(0)
})

describe('handover', () => {
  it('needs a full checklist', async () => {
    db.handover.findFirstOrThrow.mockResolvedValue({ checked: ['water'] })
    await expect(completeHandover(actor, 'd1', input)).rejects.toMatchObject({ statusCode: 409 })
    expect(db.handover.updateMany).not.toHaveBeenCalled()
  })

  it('needs open defects to be accepted on purpose', async () => {
    db.handoverDefect.count.mockResolvedValue(2)
    await expect(completeHandover(actor, 'd1', input)).rejects.toMatchObject({ statusCode: 409 })
    await expect(completeHandover(actor, 'd1', { ...input, acceptOpenDefects: true })).resolves.toBeUndefined()
  })

  it('hands keys over once', async () => {
    db.handover.updateMany.mockResolvedValue({ count: 0 })
    await expect(completeHandover(actor, 'd1', input)).rejects.toMatchObject({ statusCode: 409 })
    expect(db.auditLog.create).not.toHaveBeenCalled()
  })

  it('looks up deals only inside the signed-in company', async () => {
    db.deal.findFirst.mockResolvedValue(null)
    await expect(setDefectFixed(actor, 'other', 'x', true)).rejects.toMatchObject({ statusCode: 404 })
    expect(db.deal.findFirst.mock.calls[0]![0].where).toMatchObject({ organizationId: 'o1' })
    expect(db.handoverDefect.updateMany).not.toHaveBeenCalled()
  })
})
