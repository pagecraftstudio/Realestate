import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const { identities } = vi.hoisted(() => ({ identities: new Map<string, string>() }))
vi.mock('../src/lib/supabase.js', async (load) => ({
  ...(await load<object>()),
  verifySupabaseToken: async (t: string) => (identities.has(t) ? { id: identities.get(t) } : null),
}))

import { buildApp } from '../src/main.js'
import { prisma } from '../src/lib/prisma.js'

const run = `r${Date.now().toString(36)}`
let app: Awaited<ReturnType<typeof buildApp>>
let orgId: string

async function staff(token: string, organizationId: string, role: 'COMPANY_ADMIN' | 'VIEWER', status: 'ACTIVE' | 'INACTIVE' = 'ACTIVE') {
  const authUserId = crypto.randomUUID()
  await prisma.user.create({ data: { organizationId, email: `${token}-${run}@t.test`, role, status, authUserId } })
  identities.set(token, authUserId)
}
const get = (url: string, token?: string) =>
  app.inject({ method: 'GET', url: `/api/v1${url}`, headers: token ? { authorization: `Bearer ${token}` } : {} })

beforeAll(async () => {
  app = await buildApp()
  orgId = (await prisma.organization.create({ data: { name: run, slug: run } })).id
  const suspended = await prisma.organization.create({ data: { name: 's', slug: `${run}-s`, status: 'SUSPENDED' } })
  await staff('admin', orgId, 'COMPANY_ADMIN')
  await staff('viewer', orgId, 'VIEWER')
  await staff('disabled', orgId, 'COMPANY_ADMIN', 'INACTIVE')
  await staff('frozen', suspended.id, 'COMPANY_ADMIN')
})
afterAll(async () => { await app.close(); await prisma.$disconnect() })

const LISTS = [
  '/auth/me', '/users', '/teams', '/projects', '/buildings', '/units', '/leads', '/customers',
  '/viewings', '/offers', '/reservations', '/deals', '/contracts', '/installments', '/installments/summary', '/permissions', '/payments', '/cheques',
  '/documents', '/tasks', '/notifications', '/campaigns', '/communications', '/commissions',
  '/commissions/rules', '/audit-logs', '/property-matching', '/analytics/dashboard', '/analytics/funnel',
  '/leads/stats', '/settings/org', '/settings/lead-scoring-rules',
]

describe('every read route runs against the real schema', () => {
  it.each(LISTS)('GET %s', async (url) => {
    const res = await get(url, 'admin')
    expect([200, 404], `${url}: ${res.body.slice(0, 300)}`).toContain(res.statusCode)
  })
})

describe('paginated lists share the shape the web reads', () => {
  it.each(LISTS.filter((u) => !/auth|analytics|rules|property-matching|stats|settings|summary|permissions/.test(u)))('GET %s', async (url) => {
    const body = (await get(url, 'admin')).json()
    expect(Array.isArray(body.data), url).toBe(true)
    expect(body.meta, url).toMatchObject({ total: expect.any(Number), pages: expect.any(Number) })
  })
})

describe('access control over HTTP', () => {
  it('rejects anonymous, disabled and suspended-organization callers', async () => {
    for (const token of [undefined, 'nope', 'disabled', 'frozen']) {
      expect((await get('/users', token)).statusCode).toBe(401)
    }
  })

  it('forbids a viewer from recording money', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/v1/payments', headers: { authorization: 'Bearer viewer' }, payload: {} })
    expect(res.statusCode).toBe(403)
  })
})

describe('organization settings', () => {
  const send = (method: 'POST' | 'PATCH', url: string, token: string, payload: object) =>
    app.inject({ method, url: `/api/v1/settings${url}`, headers: { authorization: `Bearer ${token}` }, payload })

  it('saves for an admin and refuses a viewer', async () => {
    expect((await send('PATCH', '/org', 'viewer', { name: 'x' })).statusCode).toBe(403)
    const res = await send('PATCH', '/org', 'admin', { settings: { currency: 'EGP', notificationEmail: true } })
    expect(res.json().settings).toMatchObject({ currency: 'EGP', notificationEmail: true })
  })

  it('cannot edit another organization\'s scoring rule', async () => {
    const other = await prisma.organization.create({ data: { name: 'o', slug: `${run}-o` } })
    const rule = await prisma.leadScoringRule.create({ data: { organizationId: other.id, signal: 's', points: 1 } })
    expect((await send('PATCH', `/lead-scoring-rules/${rule.id}`, 'admin', { points: 99 })).statusCode).toBe(404)
  })
})
