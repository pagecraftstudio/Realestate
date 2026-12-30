/**
 * Frontend auth helpers (Supabase Auth).
 *
 * Real accounts must authenticate with Supabase and resolve to an active
 * application user through the API. Demo access is deliberately limited to
 * the published demo credentials; API requests then use the explicit
 * demo-token accepted by the backend demo middleware.
 */
import { getSupabaseBrowserClient } from './supabase/client'
import { api } from './api'
import { isDemoSessionEnabled } from './demo-mode'
import type { PermissionMap } from './rbac'
import type { CollectionRules, CommissionSettings, ReservationRules } from './hooks/use-settings'

export interface AuthUser {
  id: string
  email: string
  role: string
  organizationId: string
  organization?: { name: string; currency?: string }
  permissions?: PermissionMap
  reservationRules?: ReservationRules
  collectionRules?: CollectionRules
  commissionRules?: CommissionSettings
  profile?: {
    firstName: string | null
    lastName: string | null
    avatarUrl: string | null
  }
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  orgName: string
  orgSlug: string
  firstName: string
  lastName: string
  email: string
  password: string
  phone?: string
}

const DEMO_EMAIL = 'admin@demo-prestige.com'
const DEMO_PASSWORD = 'Demo@1234'

const DEMO_USER: AuthUser = {
  id: 'demo-user-1',
  email: DEMO_EMAIL,
  role: 'COMPANY_ADMIN',
  organizationId: 'demo-org-1',
  profile: {
    firstName: 'Ahmed',
    lastName: 'Al-Mansouri',
    avatarUrl: null,
  },
}

function setDemoSession(enabled: boolean) {
  if (typeof document === 'undefined') return
  if (enabled && isDemoSessionEnabled) {
    document.cookie = 'demo-session=true; path=/; max-age=86400; SameSite=Lax'
    document.cookie = 'sb-demo-auth-token=true; path=/; max-age=86400; SameSite=Lax'
  } else {
    document.cookie = 'demo-session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    document.cookie = 'sb-demo-auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
  }
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function login(input: LoginInput): Promise<AuthUser> {
  const supabase = getSupabaseBrowserClient()
  const email = input.email.trim().toLowerCase()

  // Demo mode is explicit, disabled in production by default, and restricted to demo credentials.
  if (isDemoSessionEnabled && email === DEMO_EMAIL && input.password === DEMO_PASSWORD) {
    const { data: existing } = await supabase.auth.getSession()
    if (!existing.session) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: input.password,
      })
      if (!error) {
        // A real Supabase account with this address should use its real token.
        const { data: signedIn } = await supabase.auth.getSession()
        if (signedIn.session) {
          setDemoSession(false)
          const { data: me } = await api.get<AuthUser>('/api/v1/auth/me', {
            headers: { Authorization: `Bearer ${signedIn.session.access_token}` },
          })
          if (!me?.email) throw new Error('Your account could not be loaded.')
          return me
        }
      }
    } else {
      setDemoSession(false)
      const { data: me } = await api.get<AuthUser>('/api/v1/auth/me', {
        headers: { Authorization: `Bearer ${existing.session.access_token}` },
      })
      if (!me?.email) throw new Error('Your account could not be loaded.')
      return me
    }

    await supabase.auth.signOut()
    setDemoSession(true)
    return DEMO_USER
  }

  setDemoSession(false)
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: input.password,
  })

  if (error || !data.session) {
    throw new Error(error?.message ?? 'Unable to create an authenticated session.')
  }

  try {
    const { data: me } = await api.get<AuthUser>('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    })
    if (!me?.email) throw new Error('Your account could not be loaded.')
    return me
  } catch (err) {
    await supabase.auth.signOut()
    throw err instanceof Error ? err : new Error('Unable to verify your account.')
  }
}

// ─── Register org ─────────────────────────────────────────────────────────────

export async function register(input: RegisterInput): Promise<void> {
  await api.post('/api/v1/auth/register', input)
  await login({ email: input.email, password: input.password })
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logout(): Promise<void> {
  const supabase = getSupabaseBrowserClient()
  await supabase.auth.signOut().catch(() => {})
  setDemoSession(false)
  await api.post('/api/v1/auth/logout').catch(() => { /* non-critical */ })
}

// ─── Get current user profile ─────────────────────────────────────────────────

export async function getMe(): Promise<AuthUser> {
  const { data } = await api.get<AuthUser>('/api/v1/auth/me')
  if (!data?.email || !data?.id) {
    throw new Error('The authenticated user profile is unavailable.')
  }
  return data
}

// ─── Get Supabase access token for Fastify API calls ──────────────────────────

export async function getAccessToken(): Promise<string | null> {
  const supabase = getSupabaseBrowserClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.access_token) return session.access_token
  if (
    isDemoSessionEnabled &&
    typeof document !== 'undefined' &&
    document.cookie.split('; ').includes('demo-session=true')
  ) {
    return 'demo-token'
  }
  return null
}
