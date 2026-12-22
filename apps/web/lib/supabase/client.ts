/**
 * Supabase browser client.
 * Safe to import in Client Components and client-side code.
 *
 * Uses NEXT_PUBLIC_* env vars (anon key only — no service role here).
 */
import { createBrowserClient } from '@supabase/ssr'

export function createSupabaseBrowserClient() {
  const url     = process.env['NEXT_PUBLIC_SUPABASE_URL'] || 'https://mock.supabase.co'
  const anonKey = process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'] || 'mock-anon-key-ai-studio'
  return createBrowserClient(url, anonKey)
}

// Singleton for client-side use
let _client: ReturnType<typeof createSupabaseBrowserClient> | null = null

export function getSupabaseBrowserClient() {
  if (!_client) _client = createSupabaseBrowserClient()
  return _client
}
