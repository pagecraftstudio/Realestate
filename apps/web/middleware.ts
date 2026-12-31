/**
 * Lightweight middleware — cookie-only session check.
 * No Supabase SDK import = tiny bundle = no cold-start timeout.
 * Full JWT validation happens inside each Server Component / Route Handler.
 */
import { type NextRequest, NextResponse } from 'next/server'
import { isDemoSessionEnabled } from './lib/demo-mode'

const PUBLIC_PATHS = ['/login', '/register', '/accept-invite', '/portal', '/api/', '/sitemap.xml', '/robots.txt']
const LOCALE_PREFIX_RE = /^\/(en|ar)(?:\/|$)/

// Supabase stores the session in a cookie whose name starts with sb- and ends with -auth-token
const SESSION_COOKIE_RE = /^sb-.+-auth-token$/

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Public marketing entry & URL-prefix locale routes
  const localeMatch = pathname.match(LOCALE_PREFIX_RE)
  if (localeMatch) {
    const requestHeaders = new Headers(req.headers)
    requestHeaders.set('x-ablaj-locale', localeMatch[1])
    return NextResponse.next({ request: { headers: requestHeaders } })
  }

  if (pathname === '/' || PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  const hasSession = req.cookies.getAll().some(({ name }) => {
    if (name === 'demo-session' || name === 'sb-demo-auth-token') {
      return isDemoSessionEnabled
    }
    return SESSION_COOKIE_RE.test(name)
  })
  if (!hasSession) {
    const loginUrl = new URL('/login', req.url)
    loginUrl.searchParams.set('from', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}
