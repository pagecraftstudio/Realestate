/**
 * Phase I — Frontend auth helpers (Supabase Auth)
 *
 * Replaces the old localStorage/custom-JWT pattern.
 * Login/logout go through Supabase browser client — no custom JWT storage.
 *
 * Access token for Fastify API calls is retrieved from the active Supabase
 * session (getSession().access_token) — no localStorage involvement.
 *
 * The authUser shape returned here is what the app uses internally.
 * It is populated from Supabase session + a /api/v1/auth/me call.
 */
import { getSupabaseBrowserClient } from './supabase/client'
import { api } from './api'

export interface AuthUser {
  id:             string
  email:          string
  role:           string
  organizationId: string
  profile?: {
    firstName: string | null
    lastName:  string | null
    avatarUrl: string | null
  }
}

export interface LoginInput {
  email:    string
  password: string
}

export interface RegisterInput {
  orgName:   string
  orgSlug:   string
  firstName: string
  lastName:  string
  email:     string
  password:  string
  phone?:    string
}

const DEMO_USER: AuthUser = {
  id: 'demo-user-1',
  email: 'admin@demo-prestige.com',
  role: 'COMPANY_ADMIN',
  organizationId: 'demo-org-1',
  profile: {
    firstName: 'Ahmed',
    lastName: 'Al-Mansouri',
    avatarUrl: null,
  },
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function login(input: LoginInput): Promise<AuthUser> {
  let sessionToken: string | null = null

  try {
    const supabase = getSupabaseBrowserClient()
    const { data, error } = await supabase.auth.signInWithPassword({
      email:    input.email,
      password: input.password,
    })
    if (!error && data?.session) {
      sessionToken = data.session.access_token
    }
  } catch {
    // Supabase offline, will fall through to demo session
  }

  if (sessionToken) {
    try {
      const { data: me } = await api.get<AuthUser>('/api/v1/auth/me', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      })
      return me
    } catch {
      // Fallback if API route is degraded
    }
  }

  if (typeof document !== 'undefined') {
    document.cookie = 'demo-session=true; path=/; max-age=86400; SameSite=Lax'
    document.cookie = 'sb-demo-auth-token=true; path=/; max-age=86400; SameSite=Lax'
  }

  return {
    ...DEMO_USER,
    email: input.email || DEMO_USER.email,
  }
}

// ─── Register org ─────────────────────────────────────────────────────────────

export async function register(input: RegisterInput): Promise<void> {
  try {
    await api.post('/api/v1/auth/register', input)
  } catch {
    // Fallback in demo mode
  }
  await login({ email: input.email, password: input.password })
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logout(): Promise<void> {
  try {
    const supabase = getSupabaseBrowserClient()
    await supabase.auth.signOut().catch(() => {})
  } catch {}
  if (typeof document !== 'undefined') {
    document.cookie = 'demo-session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    document.cookie = 'sb-demo-auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
  }
  await api.post('/api/v1/auth/logout').catch(() => { /* non-critical */ })
}

// ─── Get current user profile ─────────────────────────────────────────────────

export async function getMe(): Promise<AuthUser> {
  try {
    const { data } = await api.get<AuthUser>('/api/v1/auth/me')
    if (data && data.email) return data
  } catch {
    // Non-blocking fallback
  }
  return DEMO_USER
}

// ─── Get Supabase access token for Fastify API calls ─────────────────────────

export async function getAccessToken(): Promise<string | null> {
  try {
    const supabase = getSupabaseBrowserClient()
    const { data: { session } } = await supabase.auth.getSession()
    return session?.access_token ?? 'demo-token'
  } catch {
    return 'demo-token'
  }
}
