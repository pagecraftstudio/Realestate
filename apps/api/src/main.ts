import Fastify from 'fastify'
import fastifyCookie from '@fastify/cookie'
import fastifyCors from '@fastify/cors'
import fastifyHelmet from '@fastify/helmet'
import { getRatelimiter } from './lib/upstash.js'
import { registerRateLimitHook } from './lib/rate-limit.js'
import { expireReservations } from './modules/reservations/reservations.service.js'
import { markOverdue } from './modules/payment-plans/payment-plans.service.js'
import { listEnvelope } from './utils/list-envelope.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { usersRoutes } from './modules/users/users.routes.js'
import { teamsRoutes } from './modules/teams/teams.routes.js'
import { projectsRoutes } from './modules/projects/projects.routes.js'
import { buildingsRoutes } from './modules/buildings/buildings.routes.js'
import { floorsRoutes } from './modules/floors/floors.routes.js'
import { unitsRoutes } from './modules/units/units.routes.js'
import { leadsRoutes } from './modules/leads/leads.routes.js'
import { customersRoutes } from './modules/customers/customers.routes.js'
import { viewingsRoutes } from './modules/viewings/viewings.routes.js'
import { offersRoutes } from './modules/offers/offers.routes.js'
import { reservationsRoutes } from './modules/reservations/reservations.routes.js'
import { dealsRoutes } from './modules/deals/deals.routes.js'
import { permissionsRoutes } from './modules/settings/permissions.routes.js'
import { paymentPlansRoutes } from './modules/payment-plans/payment-plans.routes.js'
import { chequesRoutes } from './modules/payment-plans/cheques.routes.js'
import { commissionsRoutes } from './modules/commissions/commissions.routes.js'
import { tasksRoutes } from './modules/tasks/tasks.routes.js'
import { notificationsRoutes } from './modules/notifications/notifications.routes.js'
import { communicationsRoutes } from './modules/communications/communications.routes.js'
import { documentsRoutes } from './modules/documents/documents.routes.js'
import { analyticsRoutes } from './modules/analytics/analytics.routes.js'
import { auditLogsRoutes } from './modules/audit-logs/audit-logs.routes.js'
import { campaignsRoutes } from './modules/campaigns/campaigns.routes.js'
import { contractsRoutes } from './modules/contracts/contracts.routes.js'
import { propertyMatchingRoutes } from './modules/property-matching/property-matching.routes.js'
import { settingsRoutes } from './modules/settings/settings.routes.js'
import { importRoutes } from './modules/import/import.routes.js'
import { templatesRoutes } from './modules/templates/templates.routes.js'
import { portalRoutes } from './modules/portal/portal.routes.js'
import { handoverRoutes } from './modules/handover/handover.routes.js'
export { publicListings, companySite } from './modules/marketplace/marketplace.service.js'
import { marketplaceRoutes } from './modules/marketplace/marketplace.routes.js'
import { leasesRoutes } from './modules/leases/leases.routes.js'
import { ownerRequestsRoutes } from './modules/owner-requests/owner-requests.routes.js'
import { transfersRoutes } from './modules/transfers/transfers.routes.js'
import { chargesRoutes } from './modules/charges/charges.routes.js'
import { maintenanceRoutes } from './modules/maintenance/maintenance.routes.js'
import { errorHandler } from './utils/errors.js'
import fastifyMultipart from '@fastify/multipart'
import fastifyRawBody from 'fastify-raw-body'
import { prisma } from './lib/prisma.js'

// ─── Build app ────────────────────────────────────────────────────────────────

export { expireReservations, markOverdue }

export async function buildApp() {
  // Run env validation in serverless context too (not just start())
  if (process.env['NODE_ENV'] === 'production') {
    const required = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'DATABASE_URL']
    const missing = required.filter((k) => !process.env[k])
    if (missing.length) {
      console.warn(`[startup] Missing env vars: ${missing.join(', ')} — running in offline/fallback mode`)
    }
  }

  const fastify = Fastify({
    logger: { level: process.env['LOG_LEVEL'] ?? 'info' },
    trustProxy: true,
  })

  // ─── Security headers ───────────────────────────────────────────────────
  await fastify.register(fastifyHelmet, {
    contentSecurityPolicy: false, // Configured at reverse-proxy level in prod
  })

  // ─── CORS ───────────────────────────────────────────────────────────────
  await fastify.register(fastifyCors, {
    origin: (origin, cb) => {
      // Allow requests with no origin (mobile apps, curl, server-to-server)
      if (!origin) return cb(null, true)

      const allowed = [
        /^https:\/\/[a-z0-9-]+-pagecraft-studio\.vercel\.app$/,
        /^https:\/\/realestatecrm-sand\.vercel\.app$/,
        /^http:\/\/localhost:\d+$/,
      ]

      // Also allow any origins explicitly listed in CORS_ORIGIN env var
      const envOrigins = process.env['CORS_ORIGIN']?.split(',').map(o => o.trim()) ?? []
      if (envOrigins.includes(origin)) return cb(null, true)

      if (allowed.some(re => re.test(origin))) return cb(null, true)

      cb(new Error('Not allowed by CORS'), false)
    },
    credentials: true,
  })

  // ─── Rate limiting ──────────────────────────────────────────────────────
  registerRateLimitHook(fastify, getRatelimiter)

  // ─── Cookies ────────────────────────────────────────────────────────────
  await fastify.register(fastifyCookie as any, {
    secret: process.env['COOKIE_SECRET'] ?? 'dev-cookie-secret-change-in-prod',
  })

  // ─── Raw body (Phase 14 — WhatsApp webhook HMAC verification) ─────────
  // Must be registered before any body parser. global:false means only
  // routes that set config.rawBody = true will capture the raw buffer.
  await fastify.register(fastifyRawBody, {
    field:    'rawBody',   // req.rawBody = Buffer
    global:   false,       // opt-in per route via config: { rawBody: true }
    encoding: false,       // keep as Buffer, not string
    runFirst: true,        // run before other body parsers
  })

  // ─── Multipart (Phase 15 — file uploads) ───────────────────────────────
  await fastify.register(fastifyMultipart, {
    limits: {
      fileSize: 20 * 1024 * 1024, // 20 MB hard limit at transport layer
      files: 1,
      fields: 10,
    },
    attachFieldsToBody: false,
  })

  // ─── Global error handler ───────────────────────────────────────────────
  fastify.setErrorHandler(errorHandler)
  fastify.addHook('preSerialization', async (_request, _reply, payload) => listEnvelope(payload))

  // ─── Health check ───────────────────────────────────────────────────────
  fastify.get('/health', async (_request, reply) => {
    const checks: Record<string, string> = {}
    let healthy = true

    // DB probe
    try {
      await prisma.$queryRaw`SELECT 1`
      checks['db'] = 'ok'
    } catch (err) {
      checks['db'] = 'error'
      checks['dbError'] = (err as Error)?.message ?? String(err)
      healthy = false
    }

    // Upstash Redis probe (optional for diagnostics; required by production rate limiting)
    try {
      const { getUpstashRedis } = await import('./lib/upstash.js')
      const redis = getUpstashRedis()
      if (redis) {
        await redis.ping()
        checks['redis'] = 'ok'
      } else {
        checks['redis'] = 'not configured'
      }
    } catch {
      checks['redis'] = 'error'
    }

    return reply.status(healthy ? 200 : 503).send({
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      env: process.env['NODE_ENV'] ?? 'development',
      checks,
    })
  })

  // ─── API routes ─────────────────────────────────────────────────────────
  await fastify.register(
    async (api) => {
      await api.register(authRoutes, { prefix: '/auth' })
      await api.register(usersRoutes, { prefix: '/users' })
      await api.register(teamsRoutes, { prefix: '/teams' })
      // Phase 5 — Property hierarchy
      await api.register(projectsRoutes, { prefix: '/projects' })
      await api.register(buildingsRoutes, { prefix: '/buildings' })
      await api.register(floorsRoutes, { prefix: '/floors' })
      await api.register(unitsRoutes, { prefix: '/units' })
      // Phase 6 — Lead management
      await api.register(leadsRoutes, { prefix: '/leads' })
      // Phase 7 — Customer management
      await api.register(customersRoutes, { prefix: '/customers' })
      // Phase 8 — Viewings
      await api.register(viewingsRoutes, { prefix: '/viewings' })
      // Phase 9 — Offers + Reservations
      await api.register(offersRoutes, { prefix: '/offers' })
      await api.register(reservationsRoutes, { prefix: '/reservations' })
      // Phase 10 — Deals + Pipeline
      await api.register(dealsRoutes, { prefix: '/deals' })
      // Phase 11 — Payment plans + Installments + Payments
      // NOTE: paymentPlansRoutes defines paths internally as /payment-plans, /installments, /payments
      // Registered at root of /api/v1 so those paths resolve correctly.
      await api.register(permissionsRoutes, { prefix: '/permissions' })
      await api.register(paymentPlansRoutes, { prefix: '/' })
      await api.register(chequesRoutes, { prefix: '/cheques' })
      // Phase 12 — Commissions
      // NOTE: commissionsRoutes defines /commission-rules and /commissions internally
      await api.register(commissionsRoutes, { prefix: '/' })
      // Phase 13 — Tasks + Notifications
      await api.register(tasksRoutes, { prefix: '/tasks' })
      await api.register(notificationsRoutes, { prefix: '/notifications' })
      // Phase 14 — Communications + WhatsApp
      await api.register(communicationsRoutes, { prefix: '/communications' })
      // Phase 15 — Documents
      await api.register(documentsRoutes, { prefix: '/documents' })
      // Phase 16 — Analytics + Reports
      await api.register(analyticsRoutes, { prefix: '/analytics' })
      // Phase 17 — Audit logs
      await api.register(auditLogsRoutes, { prefix: '/audit-logs' })
      // Phase 18 — Campaigns / Marketing
      await api.register(campaignsRoutes, { prefix: '/campaigns' })
      // Phase 19 — Contracts
      await api.register(contractsRoutes, { prefix: '/contracts' })
      // Phase 20 — Property Matching
      await api.register(propertyMatchingRoutes, { prefix: '/property-matching' })
      await api.register(settingsRoutes, { prefix: '/settings' })
      await api.register(importRoutes, { prefix: '/import' })
      await api.register(templatesRoutes, { prefix: '/templates' })
      await api.register(portalRoutes, { prefix: '/portal' })
      await api.register(handoverRoutes, { prefix: '/handover' })
      await api.register(maintenanceRoutes, { prefix: '/maintenance' })
      await api.register(chargesRoutes, { prefix: '/charges' })
      await api.register(transfersRoutes, { prefix: '/transfers' })
      await api.register(leasesRoutes, { prefix: '/leases' })
      await api.register(marketplaceRoutes, { prefix: '/marketplace' })
      await api.register(ownerRequestsRoutes, { prefix: '/owner-requests' })
      // Future phases register here:
    },
    { prefix: '/api/v1' },
  )

  return fastify
}

// ─── Startup env validation ───────────────────────────────────────────────────

function validateEnv() {
  const required: string[] = [
    'SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'DATABASE_URL',
  ]
  const missing = required.filter((k) => !process.env[k])
  if (missing.length) {
    console.warn(`[startup] Optional env vars not set: ${missing.join(', ')} — running in dev/fallback mode`)
  }

  // Warn when Redis is missing: production requests fail closed; non-production degrades gracefully.
  if (!process.env['UPSTASH_REDIS_REST_URL'] || !process.env['UPSTASH_REDIS_REST_TOKEN']) {
    console.warn('[startup] UPSTASH_REDIS_REST_URL/TOKEN not set — production API requests will return 503')
  }
}

// ─── Start ────────────────────────────────────────────────────────────────────

async function start() {
  validateEnv()

  const app = await buildApp()
  const port = Number(process.env['PORT'] ?? 4000)
  const host = process.env['HOST'] ?? '0.0.0.0'

  // ─── Graceful shutdown ───────────────────────────────────────────────────
  const shutdown = async (signal: string) => {
    app.log.info(`Received ${signal} — shutting down gracefully`)
    try {
      await app.close()
      app.log.info('Server closed')
      process.exit(0)
    } catch (err) {
      app.log.error(err, 'Error during shutdown')
      process.exit(1)
    }
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT',  () => shutdown('SIGINT'))

  // ─── Unhandled rejection guard ────────────────────────────────────────────
  process.on('unhandledRejection', (reason) => {
    app.log.error({ reason }, 'Unhandled promise rejection')
  })

  try {
    await app.listen({ port, host })
    app.log.info(`🚀 API listening on http://${host}:${port}`)
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  start()
}
