/**
 * Axios API client (Supabase session-based auth).
 *
 * Real requests carry the active Supabase access token. The demo token is
 * attached only while the explicit demo-session cookie is present.
 * On 401, Supabase gets one refresh attempt before the user is signed out.
 */
import axios, { type AxiosError } from 'axios'
import { getSupabaseBrowserClient } from './supabase/client'
import { isDemoSessionEnabled } from './demo-mode'

export const api = axios.create({
  baseURL: '',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

function getSupabase() {
  return getSupabaseBrowserClient()
}

api.interceptors.request.use(async (config) => {
  if (typeof window === 'undefined') return config
  if (config.headers['Authorization']) return config

  const supabase = getSupabase()
  const { data: { session } } = await supabase.auth.getSession()

  if (session?.access_token) {
    config.headers['Authorization'] = `Bearer ${session.access_token}`
  } else if (isDemoSessionEnabled && document.cookie.split('; ').includes('demo-session=true')) {
    config.headers['Authorization'] = 'Bearer demo-token'
  }

  return config
})

let refreshingPromise: Promise<string | null> | null = null

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as typeof error.config & { _retry?: boolean }

    if (error.response?.status === 401 && !original?._retry) {
      original._retry = true

      if (
        isDemoSessionEnabled &&
        typeof document !== 'undefined' &&
        document.cookie.split('; ').includes('demo-session=true')
      ) {
        return Promise.reject(error)
      }

      if (!refreshingPromise) {
        refreshingPromise = (async () => {
          const supabase = getSupabase()
          const { data, error: refreshErr } = await supabase.auth.refreshSession()
          if (refreshErr || !data.session) return null
          return data.session.access_token
        })().finally(() => { refreshingPromise = null })
      }

      try {
        const token = await refreshingPromise
        if (!token) throw new Error('Session expired')
        if (original?.headers) original.headers['Authorization'] = `Bearer ${token}`
        return api(original!)
      } catch {
        const supabase = getSupabase()
        await supabase.auth.signOut()
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  },
)

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (error.response?.data as { error?: string })?.error ?? error.message
  }
  return error instanceof Error ? error.message : 'An unexpected error occurred'
}
