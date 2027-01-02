import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ deal: { findFirst: vi.fn() }, ownerRequest: { create: vi.fn() }, auditLog: { create: vi.fn() } }))
vi.mock('../../../lib/prisma.js', () => ({ prisma: db }))

import { createRequest, createSchema } from '../owner-requests.service.js'

const actor = { userId: 'u1', organizationId: 'o1', role: 'COMPANY_ADMIN' } as never
const ask = createSchema.parse({ kind: 'RESALE', asking: '900000' })

describe('owner requests', () => {
  beforeEach(() => vi.resetAllMocks())

  it('refuses a cancelled deal', async () => {
    db.deal.findFirst.mockResolvedValue({ status: 'CANCELLED' })
    await expect(createRequest(actor, 'd1', ask)).rejects.toThrow('cancelled')
    expect(db.ownerRequest.create).not.toHaveBeenCalled()
  })

  it('says so when one is already open', async () => {
    db.deal.findFirst.mockResolvedValue({ status: 'CONTRACTED' })
    db.ownerRequest.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'x' }))
    await expect(createRequest(actor, 'd1', ask)).rejects.toThrow('already an open request')
  })
})
