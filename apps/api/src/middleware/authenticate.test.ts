import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const findFirst = vi.fn()
const create = vi.fn()
const verify = vi.fn()

vi.mock('../lib/prisma.js', () => ({ prisma: { user: { findFirst, create, update: vi.fn(async () => ({})) } } }))
vi.mock('../lib/supabase.js', () => ({ verifySupabaseToken: verify }))

const { authenticate } = await import('./authenticate.js')

async function run(token: string) {
  const request: any = { headers: { authorization: `Bearer ${token}` } }
  const reply: any = { status: vi.fn(() => reply), send: vi.fn() }
  await authenticate(request, reply)
  return { user: request.authUser, status: reply.status.mock.calls[0]?.[0] }
}

beforeEach(() => { vi.clearAllMocks(); verify.mockResolvedValue(null) })
afterEach(() => { vi.unstubAllEnvs() })

describe('authenticate', () => {
  it.each(['demo-token', 'demo', 'demo-anything'])('rejects %s by default', async (token) => {
    expect(await run(token)).toEqual({ user: undefined, status: 401 })
  })

  it('rejects the demo token in production even when the flag is set', async () => {
    vi.stubEnv('ALLOW_DEMO_AUTH', 'true')
    vi.stubEnv('NODE_ENV', 'production')
    expect((await run('demo-token')).status).toBe(401)
  })

  it('never creates a staff user from sign-up metadata', async () => {
    verify.mockResolvedValue({ id: 'attacker', email: 'a@x.test', user_metadata: { organization_id: 'org1', role: 'SUPER_ADMIN' } })
    findFirst.mockResolvedValue(null)
    expect(await run('jwt')).toEqual({ user: undefined, status: 401 })
    expect(create).not.toHaveBeenCalled()
  })

  it('matches staff by auth_user_id only and takes the role from the database', async () => {
    verify.mockResolvedValue({ id: 'auth-1', email: 'admin@x.test', user_metadata: { role: 'SUPER_ADMIN' } })
    findFirst.mockResolvedValue({ id: 'u1', organizationId: 'org1', role: 'VIEWER' })
    expect((await run('jwt')).user).toMatchObject({ userId: 'u1', role: 'VIEWER' })
    expect(findFirst.mock.calls[0]![0].where).toEqual({
      authUserId: 'auth-1',
      status: 'ACTIVE',
      organization: { status: { notIn: ['SUSPENDED', 'CANCELLED'] } },
    })
  })
})
