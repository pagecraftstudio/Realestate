import { PrismaClient } from '@prisma/client'

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined
}

// Database errors must surface to the caller. Never substitute placeholder results:
// a failed write has to fail the request.
/**
 * A server instance handles several requests at once and a dashboard runs queries in parallel,
 * so one pooled connection times out. The transaction pooler shares the real connections.
 * shortcut: fixed at 5; tune when the pooler's client limit (200 on the free plan) gets close.
 */
export const pooledUrl = (url: string | undefined) => url?.replace(/([?&]connection_limit=)1(?!\d)/, '$15')

export const prisma: PrismaClient =
  global.__prisma ?? new PrismaClient({ log: ['warn', 'error'], datasourceUrl: pooledUrl(process.env['DATABASE_URL']) })

if (process.env['NODE_ENV'] !== 'production') {
  global.__prisma = prisma
}
