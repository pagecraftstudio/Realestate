import type { FastifyInstance } from 'fastify'

export interface RateLimiter {
  limit(identifier: string): Promise<{ success: boolean }>
}

/**
 * Register distributed rate limiting.
 * Production rejects requests when the limiter is missing or Redis errors.
 * Non-production keeps the local-development fail-open behavior.
 */
export function registerRateLimitHook(
  fastify: FastifyInstance,
  getLimiter: () => RateLimiter | null,
  getNodeEnv: () => string | undefined = () => process.env['NODE_ENV'],
): void {
  fastify.addHook('onRequest', async (request, reply) => {
    if (request.url.split('?')[0] === '/health') return

    const production = getNodeEnv() === 'production'
    const limiter = getLimiter()

    if (!limiter) {
      if (production) {
        request.log.error('[ratelimit] limiter unavailable; rejecting request')
        return reply.status(503).send({ error: 'Rate limiting service unavailable' })
      }
      request.log.warn('[ratelimit] limiter unavailable outside production; continuing without rate limiting')
      return
    }

    try {
      const { success } = await limiter.limit(request.ip ?? 'anonymous')
      if (!success) return reply.status(429).send({ error: 'Too many requests' })
    } catch (err) {
      request.log.error({ err }, '[ratelimit] Redis request failed')
      if (production) {
        return reply.status(503).send({ error: 'Rate limiting service unavailable' })
      }
    }
  })
}
