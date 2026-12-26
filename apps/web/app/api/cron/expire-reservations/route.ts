/**
 * Vercel Cron — expires overdue reservations.
 * Schedule: daily midnight UTC (apps/web/vercel.json). Requires CRON_SECRET.
 */

import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  const secret = process.env['CRON_SECRET']
  if (!secret) {
    console.error('[cron] CRON_SECRET is not configured')
    return NextResponse.json({ error: 'Cron authentication is not configured' }, { status: 500 })
  }
  if (req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Compiled API package, same as the catch-all route.
    const { expireReservations } = require('api') as { expireReservations: () => Promise<number> }
    return NextResponse.json({ expired: await expireReservations() })
  } catch (err) {
    console.error('[cron] expire-reservations error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
