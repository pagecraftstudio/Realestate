/**
 * Single source of truth for gating preview/demo authentication shims.
 *
 * Production builds disable `demo-session`, `demo-token`, and the forged
 * `sb-demo-auth-token` cookie by default unless explicitly opted in via
 * NEXT_PUBLIC_ALLOW_DEMO_SESSION=true (e.g., an isolated staging demo).
 */
export const isDemoSessionEnabled =
  process.env.NODE_ENV !== 'production' ||
  process.env.NEXT_PUBLIC_ALLOW_DEMO_SESSION === 'true'
