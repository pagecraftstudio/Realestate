/**
 * Vercel Cron Job — expires overdue reservations.
 * Schedule is configured in vercel.json.
 * Requires CRON_SECRET in every deployed environment.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node'
import { timingSafeEqual } from 'node:crypto'
import { expireReservations } from '../modules/reservations/reservations.service.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const secret = process.env['CRON_SECRET']
  if (!secret) {
    console.error('[cron/expire-reservations] CRON_SECRET is not configured')
    return res.status(500).json({ error: 'Cron authentication is not configured' })
  }

  const authorization = req.headers['authorization']
  const provided = Buffer.from(typeof authorization === 'string' ? authorization : '')
  const expected = Buffer.from(`Bearer ${secret}`)

  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  try {
    const expired = await expireReservations()
    console.info(`[cron] expired ${expired} reservations`)
    return res.json({ expired })
  } catch (err) {
    console.error('[cron/expire-reservations]', err)
    return res.status(500).json({ error: 'Internal error' })
  }
}
