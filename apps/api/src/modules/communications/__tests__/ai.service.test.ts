import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../../lib/prisma.js', () => ({
  prisma: { organization: { findUniqueOrThrow: async () => ({ name: 'Palm Co', currency: 'EGP' }) } },
}))
vi.mock('../follow-ups.service.js', () => ({
  followUps: async () => ({
    late: [{ customerId: 'c1', name: 'Mona', phone: '01000000000', amount: 0.1, count: 1, dueDate: new Date('2026-12-01'), sentToday: false },
      { customerId: 'c2', name: 'Ali', phone: '01111111111', amount: 0.2, count: 1, dueDate: new Date('2026-12-02'), sentToday: false }],
    due: [], viewings: [], leads: [],
    custom: [{ id: 'r1', name: 'Big', kind: 'late', message: 'Pay please', rows: [{ customerId: 'c9', name: 'Hoda', phone: '01222222222', amount: 5 }] }],
  }),
}))

import { ask, draftMessage } from '../ai.service.js'

const actor = { organizationId: 'o1' } as never
const fetchMock = vi.fn(async (_url: string, _init: { body: string }) => new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] })))
const sent = () => fetchMock.mock.calls[0]![1].body

beforeEach(() => { vi.stubGlobal('fetch', fetchMock); process.env['GROQ_API_KEY'] = 'test' })
afterEach(() => { vi.unstubAllGlobals(); fetchMock.mockClear(); delete process.env['GROQ_API_KEY'] })

describe('AI follow-up help', () => {
  it('sends no phone numbers or ids, and totals money exactly', async () => {
    await ask(actor, { question: 'who is late?', locale: 'en' })
    expect(sent()).not.toMatch(/0100000|0111111|c1|c2/)
    expect(sent()).toContain('\\"total\\":0.3,')
  })

  it('drafts only for a client on this user’s own list', async () => {
    await expect(draftMessage(actor, { kind: 'late', id: 'other-company', locale: 'ar' })).rejects.toMatchObject({ statusCode: 404 })
    expect(fetchMock).not.toHaveBeenCalled()
    await expect(draftMessage(actor, { kind: 'late', id: 'c1', locale: 'ar' })).resolves.toEqual({ text: 'ok' })
    expect(sent()).toContain('Mona')
    expect(sent()).not.toMatch(/Ali|0100000/)
  })

  it('drafts from a company rule’s own list and wording', async () => {
    await expect(draftMessage(actor, { kind: 'late', ruleId: 'nope', id: 'c9', locale: 'en' })).rejects.toMatchObject({ statusCode: 404 })
    await draftMessage(actor, { kind: 'late', ruleId: 'r1', id: 'c9', locale: 'en' })
    expect(sent()).toContain('Pay please')
    expect(sent()).not.toMatch(/0122222/)
  })

  it('stays off without a key', async () => {
    delete process.env['GROQ_API_KEY']
    await expect(ask(actor, { question: 'who is late?', locale: 'en' })).rejects.toMatchObject({ statusCode: 503 })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
