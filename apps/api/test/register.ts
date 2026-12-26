import type { FastifyInstance } from 'fastify'
import { prisma } from '../src/lib/prisma.js'
import { createAuthUser } from '../src/lib/supabase.js'

/** Registers an organization, then signs its admin in (registration itself returns no token). */
export async function register(app: FastifyInstance, payload: { email: string; password: string; [k: string]: unknown }) {
  const res = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload })
  if (res.statusCode !== 201) return res
  const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: payload.email, password: payload.password } })
  const user = await prisma.user.findFirstOrThrow({ where: { email: payload.email.toLowerCase() } })
  const body = { accessToken: login.json().accessToken, organization: { id: user.organizationId }, user: { id: user.id } }
  return { statusCode: res.statusCode, body: res.body, json: () => body }
}

/** An already-active sales agent (the invite/accept flow itself is covered in integrity.int.test.ts). */
export async function createAgent(app: FastifyInstance, organizationId: string, email: string, password = 'Secret123') {
  const { id: authUserId } = await createAuthUser({ email, password, metadata: {} })
  const user = await prisma.user.create({
    data: { organizationId, authUserId, email, role: 'SALES_AGENT', status: 'ACTIVE', profile: { create: { firstName: 'Sales', lastName: 'Agent' } } },
  })
  const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } })
  return { id: user.id, token: login.json().accessToken as string }
}
