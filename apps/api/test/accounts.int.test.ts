import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { buildApp } from '../src/main.js'
import { prisma } from '../src/lib/prisma.js'

const run = `a${Date.now().toString(36)}`
const email = `admin-${run}@t.test`
const password = 'Secret123'
let app: Awaited<ReturnType<typeof buildApp>>
let token: string

const call = (method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: object, bearer = token) =>
  app.inject({ method, url: `/api/v1${url}`, payload, headers: bearer ? { authorization: `Bearer ${bearer}` } : {} })
const register = (over: object = {}) =>
  call('POST', '/auth/register', { orgName: 'Org', orgSlug: run, firstName: 'A', lastName: 'B', email, password, ...over }, '')

beforeAll(async () => {
  app = await buildApp()
})
afterAll(async () => { await app.close(); await prisma.$disconnect() })

describe('register and login', () => {
  it('creates the organization and its admin', async () => {
    const res = await register()
    expect(res.statusCode, res.body).toBe(201)
    expect(await prisma.user.findFirst({ where: { email } })).toMatchObject({ role: 'COMPANY_ADMIN', status: 'ACTIVE' })
  })

  it('rejects a duplicate slug, duplicate email and weak password', async () => {
    expect((await register({ email: `other-${run}@t.test` })).statusCode).toBe(409)
    expect((await register({ orgSlug: `${run}-2` })).statusCode).toBe(409)
    expect((await register({ orgSlug: `${run}-3`, email: `w-${run}@t.test`, password: 'weak' })).statusCode).toBe(400)
  })

  it('logs in with the right password only', async () => {
    expect((await call('POST', '/auth/login', { email, password: 'WrongPass1' }, '')).statusCode).toBe(401)
    expect((await call('POST', '/auth/login', { email: 'nobody@t.test', password }, '')).statusCode).toBe(401)
    const res = await call('POST', '/auth/login', { email, password }, '')
    expect(res.statusCode, res.body).toBe(200)
    token = res.json().accessToken
    expect((await call('GET', '/auth/me')).json().email).toBe(email)
    expect((await call('GET', '/auth/me', undefined, '')).statusCode).toBe(401)
  })
})

describe('users and teams', () => {
  let userId: string
  let teamId: string

  it('invites, lists, reads and re-roles a user', async () => {
    const invite = { email: `agent-${run}@t.test`, role: 'SALES_AGENT', firstName: 'T', lastName: 'A' }
    const res = await call('POST', '/users/invite', invite)
    expect(res.statusCode, res.body).toBe(201)
    userId = res.json().id
    expect((await call('GET', '/users')).json().data).toHaveLength(2)
    expect((await call('GET', `/users/${userId}`)).statusCode).toBe(200)
    expect((await call('GET', '/users/nope')).statusCode).toBe(404)
    expect((await call('PATCH', `/users/${userId}`, { role: 'SALES_MANAGER' })).json().role).toBe('SALES_MANAGER')
  })

  it('creates, renames and rejects a duplicate team', async () => {
    const res = await call('POST', '/teams', { name: 'Alpha' })
    expect(res.statusCode, res.body).toBe(201)
    teamId = res.json().id
    expect((await call('POST', '/teams', { name: 'Alpha' })).statusCode).toBe(409)
    expect((await call('PATCH', `/teams/${teamId}`, { name: 'Beta' })).json().name).toBe('Beta')
    expect((await call('GET', '/teams')).statusCode).toBe(200)
  })

  it('manages membership and deletes the team', async () => {
    expect((await call('POST', `/teams/${teamId}/members`, { userId })).statusCode).toBeLessThan(300)
    expect((await call('POST', `/teams/${teamId}/members`, { userId })).statusCode).toBe(409)
    expect((await call('DELETE', `/teams/${teamId}/members/${userId}`)).statusCode).toBeLessThan(300)
    expect((await call('DELETE', `/teams/${teamId}`)).statusCode).toBeLessThan(300)
  })
})
