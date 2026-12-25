import { PrismaClient } from '@prisma/client'

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined
}

// Database errors must surface to the caller. Never substitute placeholder results:
// a failed write has to fail the request.
export const prisma: PrismaClient =
  global.__prisma ?? new PrismaClient({ log: ['warn', 'error'] })

if (process.env['NODE_ENV'] !== 'production') {
  global.__prisma = prisma
}
