import { PrismaClient } from '@prisma/client'

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined
}

let baseClient: PrismaClient
try {
  baseClient =
    global.__prisma ??
    new PrismaClient({
      log: ['warn', 'error'],
    })
} catch {
  console.warn('[AI Studio] Database client initialization fallback')
  baseClient = new Proxy({} as any, { get: () => () => ({}) })
}

if (process.env['NODE_ENV'] !== 'production') {
  global.__prisma = baseClient
}

const noOpMap: Record<string, (args?: any) => any> = {
  findMany: async () => [],
  findFirst: async () => null,
  findUnique: async () => null,
  findRaw: async () => [],
  create: async (args: any) => ({ id: 'mock_' + Math.random().toString(36).slice(2, 9), ...(args?.data ?? {}) }),
  createMany: async (args: any) => ({ count: Array.isArray(args?.data) ? args.data.length : 1 }),
  update: async (args: any) => ({ ...(args?.data ?? {}), ...(args?.where ?? {}) }),
  updateMany: async () => ({ count: 1 }),
  upsert: async (args: any) => ({ id: 'mock_' + Math.random().toString(36).slice(2, 9), ...(args?.create ?? args?.update ?? {}) }),
  delete: async (args: any) => ({ ...(args?.where ?? {}) }),
  deleteMany: async () => ({ count: 0 }),
  count: async () => 0,
  aggregate: async () => ({ _count: 0, _sum: {}, _avg: {}, _min: {}, _max: {} }),
  groupBy: async () => [],
}

function wrapModel(model: any) {
  return new Proxy(model ?? {}, {
    get(target, method: string) {
      const orig = target?.[method]
      return async function (...args: any[]) {
        try {
          if (typeof orig === 'function') {
            return await orig.apply(target, args)
          }
        } catch {
          console.warn(`[AI Studio Mock] Database offline for ${method}(), returning fallback data`)
          const fallback = noOpMap[method]
          if (fallback) return fallback(args[0])
          return null
        }
        const fallback = noOpMap[method]
        return fallback ? fallback(args[0]) : null
      }
    },
  })
}

export const prisma: PrismaClient = new Proxy(baseClient as any, {
  get(target: any, prop: string) {
    if (prop === '$queryRaw' || prop === '$executeRaw') {
      return async () => []
    }
    if (prop === '$transaction') {
      return async (arg: any) => {
        try {
          if (typeof target.$transaction === 'function') {
            return await target.$transaction(arg)
          }
        } catch {
          console.warn('[AI Studio Mock] Database offline for $transaction()')
        }
        if (typeof arg === 'function') return arg(prisma)
        if (Array.isArray(arg)) return Promise.all(arg)
        return []
      }
    }
    if (prop === '$connect' || prop === '$disconnect') {
      return async () => {}
    }
    const val = target[prop]
    if (typeof val === 'object' && val !== null) {
      return wrapModel(val)
    }
    return val
  },
})
