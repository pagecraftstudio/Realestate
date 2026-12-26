// Setup file for the integration suite: Supabase Auth is faked in memory, the database is real.
import { vi } from 'vitest'

const fake = vi.hoisted(() => {
  const users = new Map<string, { id: string; password: string }>()
  const session = (id: string) => ({ access_token: `tok-${id}`, refresh_token: 'r', expires_at: 0 })
  const admin = {
    createUser: async (email: string, password: string) => {
      const id = crypto.randomUUID()
      users.set(email, { id, password })
      return { id }
    },
    inviteUserByEmail: async () => ({ data: { user: { id: crypto.randomUUID() } }, error: null }),
    updateUserById: async () => ({ error: null }),
    deleteUser: async () => ({ error: null }),
    signOut: async () => ({ error: null }),
  }
  const signIn = async ({ email, password }: { email: string; password: string }) => {
    const u = users.get(email)
    return u && u.password === password
      ? { data: { user: { id: u.id, email }, session: session(u.id) }, error: null }
      : { data: { user: null, session: null }, error: { message: 'Invalid login credentials' } }
  }
  process.env['SUPABASE_URL'] ??= 'http://supabase.test'
  process.env['SUPABASE_ANON_KEY'] ??= 'anon'
  return { admin, signIn }
})

vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { signInWithPassword: fake.signIn } }) }))
vi.mock('../src/lib/supabase.js', () => ({
  getSupabaseAdmin: () => ({ auth: { admin: fake.admin } }),
  supabaseAdmin: { auth: { admin: fake.admin } },
  createAuthUser: (p: { email: string; password: string }) => fake.admin.createUser(p.email, p.password),
  deleteAuthUser: async () => undefined,
  verifySupabaseToken: async (t: string) => (t.startsWith('tok-') ? { id: t.slice(4) } : null),
}))
