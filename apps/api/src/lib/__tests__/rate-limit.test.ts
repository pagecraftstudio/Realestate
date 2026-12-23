import Fastify from 'fastify'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerRateLimitHook } from '../rate-limit.js'

describe('production rate limiting', () => {
  let app: ReturnType<typeof Fastify> | undefined

  afterEach(async () => {
    if (app) await app.close()
    app = undefined
  })

  async function build(
    getLimiter: Parameters<typeof registerRateLimitHook>[1],
    nodeEnv = 'production',
  ) {
    app = Fastify({ logger: false })
    registerRateLimitHook(app, getLimiter, () => nodeEnv)
    app.get('/health', async () => ({ status: 'ok' }))
    app.get('/protected', async () => ({ ok: true }))
    await app.ready()
    return app
  }

  it('returns 503 in production when the limiter is unavailable', async () => {
    const getLimiter = vi.fn(() => null)
    const server = await build(getLimiter)

    const response = await server.inject({ method: 'GET', url: '/protected' })

    expect(response.statusCode).toBe(503)
    expect(response.json()).toEqual({ error: 'Rate limiting service unavailable' })
    expect(getLimiter).toHaveBeenCalledOnce()
  })

  it('returns 503 in production when Redis throws', async () => {
    const server = await build(() => ({
      limit: vi.fn().mockRejectedValue(new Error('Redis unavailable')),
    }))

    const response = await server.inject({ method: 'GET', url: '/protected' })

    expect(response.statusCode).toBe(503)
    expect(response.json()).toEqual({ error: 'Rate limiting service unavailable' })
  })

  it('returns 429 when the limiter rejects a request', async () => {
    const limit = vi.fn().mockResolvedValue({ success: false })
    const server = await build(() => ({ limit }))

    const response = await server.inject({ method: 'GET', url: '/protected' })

    expect(response.statusCode).toBe(429)
    expect(response.json()).toEqual({ error: 'Too many requests' })
    expect(limit).toHaveBeenCalledOnce()
    expect(limit).toHaveBeenCalledWith('127.0.0.1')
  })

  it('allows a request when the limiter accepts it', async () => {
    const server = await build(() => ({
      limit: vi.fn().mockResolvedValue({ success: true }),
    }))

    const response = await server.inject({ method: 'GET', url: '/protected' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ ok: true })
  })

  it('keeps the health endpoint reachable without consulting the limiter', async () => {
    const getLimiter = vi.fn(() => null)
    const server = await build(getLimiter)

    const response = await server.inject({ method: 'GET', url: '/health?probe=1' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: 'ok' })
    expect(getLimiter).not.toHaveBeenCalled()
  })

  it('fails open outside production when the limiter is unavailable', async () => {
    const server = await build(() => null, 'test')

    const response = await server.inject({ method: 'GET', url: '/protected' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ ok: true })
  })

  it('fails open outside production when Redis throws', async () => {
    const server = await build(() => ({
      limit: vi.fn().mockRejectedValue(new Error('Redis unavailable')),
    }), 'development')

    const response = await server.inject({ method: 'GET', url: '/protected' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ ok: true })
  })
})
