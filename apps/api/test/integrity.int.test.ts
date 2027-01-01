import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const { identities, admin } = vi.hoisted(() => ({
  identities: new Map<string, string>(), // token -> auth uid
  admin: {
    inviteUserByEmail: async () => ({ data: { user: { id: crypto.randomUUID() } }, error: null }),
    updateUserById: async () => ({ error: null }),
  },
}))
// The identity provider is the only thing faked; every database operation is real.
vi.mock('../src/lib/supabase.js', () => ({
  getSupabaseAdmin: () => ({ auth: { admin } }),
  supabaseAdmin: { auth: { admin } },
  createAuthUser: vi.fn(),
  deleteAuthUser: vi.fn(async () => undefined),
  verifySupabaseToken: vi.fn(async (t: string) => (identities.has(t) ? { id: identities.get(t) } : null)),
}))

vi.mock('../src/lib/storage.js', async (real) => ({
  ...(await real<typeof import('../src/lib/storage.js')>()),
  uploadFile: vi.fn(async (p: { mimeType: string; body: Buffer }) => ({ mimeType: p.mimeType, sizeBytes: p.body.byteLength })),
  getPresignedDownloadUrl: vi.fn(async () => 'https://signed.example'),
  deleteFile: vi.fn(async () => undefined),
  downloadFile: vi.fn(),
}))

import { prisma } from '../src/lib/prisma.js'
import * as templates from '../src/modules/templates/templates.service.js'
import { defaultContract } from '../src/modules/templates/default-contract.js'
import PizZip from 'pizzip'
import * as portal from '../src/modules/portal/portal.service.js'
import * as documents from '../src/modules/documents/documents.service.js'
import * as customers from '../src/modules/customers/customers.service.js'
import * as reservations from '../src/modules/reservations/reservations.service.js'
import * as deals from '../src/modules/deals/deals.service.js'
import { followUps } from '../src/modules/communications/follow-ups.service.js'
import { logCommunication } from '../src/modules/communications/communications.service.js'
import * as payments from '../src/modules/payment-plans/payment-plans.service.js'
import * as units from '../src/modules/units/units.service.js'
import * as users from '../src/modules/users/users.service.js'
import * as perms from '../src/modules/settings/permissions.service.js'
import * as commissions from '../src/modules/commissions/commissions.service.js'
import { commissionRules } from '../src/lib/commission-rules.js'
import { collectionRules } from '../src/lib/collection-rules.js'
import * as leads from '../src/modules/leads/leads.service.js'
import { salesRules, assertDiscountAllowed, reservationRules } from '../src/lib/sales-rules.js'
import { permissionsFor } from '../src/lib/permissions.js'
import { can } from '../src/lib/rbac.js'
import { collectionsSummary } from '../src/modules/payment-plans/collections.service.js'
import * as analytics from '../src/modules/analytics/analytics.service.js'
import * as reschedules from '../src/modules/payment-plans/reschedules.service.js'
import * as refunds from '../src/modules/payment-plans/refunds.service.js'
import * as cheques from '../src/modules/payment-plans/cheques.service.js'
import { acceptInvite } from '../src/modules/auth/auth.service.js'
import type { AuthUser } from '../src/types/auth.js'

const run = Date.now().toString(36)
let seq = 0

async function makeOrg(name: string) {
  const org = await prisma.organization.create({ data: { name, slug: `${name}-${run}`, currency: 'EGP' } })
  const user = await prisma.user.create({
    data: { organizationId: org.id, email: `${name}-${run}@t.test`, role: 'COMPANY_ADMIN', status: 'ACTIVE', authUserId: crypto.randomUUID() },
  })
  const project = await prisma.project.create({ data: { organizationId: org.id, name: 'P' } })
  const customer = await prisma.customer.create({ data: { organizationId: org.id, fullName: 'C', phone: '1' } })
  const actor: AuthUser = { id: user.id, userId: user.id, organizationId: org.id, role: 'COMPANY_ADMIN', supabaseUid: user.authUserId! }
  return { org, project, customer, actor, authUserId: user.authUserId! }
}
type Org = Awaited<ReturnType<typeof makeOrg>>
let a: Org, b: Org

const newUnit = (o: Org, status: 'AVAILABLE' | 'SOLD' | 'RENTED' | 'UNAVAILABLE' | 'CONTRACTED' = 'AVAILABLE') =>
  prisma.unit.create({ data: { organizationId: o.org.id, projectId: o.project.id, unitNumber: `U${++seq}`, price: 1000, status } })
const reserve = (o: Org, unitId: string) =>
  reservations.createReservation(o.actor, { unitId, customerId: o.customer.id } as never)
const newDeal = (o: Org, unitId: string, extra: object = {}) =>
  deals.createDeal(o.actor, { unitId, customerId: o.customer.id, salePrice: 1000, discount: 0, ...extra } as never)
const fulfilled = (r: PromiseSettledResult<unknown>[]) => r.filter((x) => x.status === 'fulfilled').length
const pay = (o: Org, dealId: string, amount: number, extra: object = {}) =>
  payments.recordPayment(o.actor, { dealId, amount, method: 'CASH', paidAt: new Date().toISOString(), ...extra } as never)

beforeAll(async () => { a = await makeOrg('alpha'); b = await makeOrg('beta') })
afterAll(async () => { await prisma.$disconnect() })

describe('reservations', () => {
  it('lets exactly one of five concurrent requests win', async () => {
    const unit = await newUnit(a)
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => reserve(a, unit.id)))
    expect(fulfilled(results)).toBe(1)
    expect(await prisma.reservation.count({ where: { unitId: unit.id } })).toBe(1)
  })

  it.each(['SOLD', 'RENTED', 'UNAVAILABLE', 'CONTRACTED'] as const)('refuses a %s unit', async (status) => {
    const unit = await newUnit(a, status)
    await expect(reserve(a, unit.id)).rejects.toThrow('not available')
  })

  it('keeps history: cancel releases the unit and it can be reserved again', async () => {
    const unit = await newUnit(a)
    const first = await reserve(a, unit.id)
    await reservations.cancelReservation(a.actor, first.id, {} as never)
    await expect(reservations.cancelReservation(a.actor, first.id, {} as never)).rejects.toThrow('already')
    await reserve(a, unit.id)
    expect(await prisma.reservation.count({ where: { unitId: unit.id } })).toBe(2)
  })

  it('expires overdue reservations once and frees only their units', async () => {
    const [due, live] = [await newUnit(a), await newUnit(a)]
    const old = await reserve(a, due.id)
    await reserve(a, live.id)
    await prisma.reservation.update({ where: { id: old.id }, data: { expiresAt: new Date(0) } })
    expect(await reservations.expireReservations()).toBe(1)
    expect(await reservations.expireReservations()).toBe(0)
    expect((await prisma.unit.findUnique({ where: { id: due.id } }))!.status).toBe('AVAILABLE')
    expect((await prisma.unit.findUnique({ where: { id: live.id } }))!.status).toBe('RESERVED')
  })

  it('writes an audit record with actor and organization', async () => {
    const r = await reserve(a, (await newUnit(a)).id)
    const log = await prisma.auditLog.findFirst({ where: { entityType: 'Reservation', entityId: r.id } })
    expect(log).toMatchObject({ organizationId: a.org.id, actorId: a.actor.userId, action: 'CREATE' })
  })

  it('blocks putting a reserved unit back on the market by hand', async () => {
    const unit = await newUnit(a)
    await reserve(a, unit.id)
    await expect(units.updateUnit(a.actor, unit.id, { status: 'AVAILABLE' } as never)).rejects.toThrow('Cancel the active')
  })
})

describe('deals', () => {
  it('lets one of two concurrent deals win', async () => {
    const unit = await newUnit(a)
    expect(fulfilled(await Promise.allSettled([newDeal(a, unit.id), newDeal(a, unit.id)]))).toBe(1)
  })

  it('allocates distinct numbers to concurrent deals', async () => {
    const made = await Promise.all((await Promise.all([1, 2, 3, 4].map(() => newUnit(a)))).map((u) => newDeal(a, u.id)))
    expect(new Set(made.map((d) => d.dealNumber)).size).toBe(4)
  })

  it('allows a new deal after cancellation and forbids moving backwards', async () => {
    const unit = await newUnit(a)
    const first = await newDeal(a, unit.id)
    await deals.updateDealStatus(a.actor, first.id, { status: 'CONTRACTED' })
    await expect(deals.updateDealStatus(a.actor, first.id, { status: 'DRAFT' })).rejects.toThrow('Cannot move')
    await deals.updateDealStatus(a.actor, first.id, { status: 'CANCELLED' })
    expect((await prisma.unit.findUnique({ where: { id: unit.id } }))!.status).toBe('AVAILABLE')
    await newDeal(a, unit.id)
  })

  it('will not bypass another customer\'s reservation', async () => {
    const unit = await newUnit(a)
    const r = await reserve(a, unit.id)
    await expect(newDeal(a, unit.id)).rejects.toThrow('convert it')
    await newDeal(a, unit.id, { reservationId: r.id })
  })
})

describe('payments', () => {
  async function planned() {
    const deal = await newDeal(a, (await newUnit(a)).id)
    await payments.createPaymentPlan(a.actor, {
      dealId: deal.id, totalAmount: 1000, downPayment: 100, handoverAmount: 0,
      installmentCount: 7, frequencyMonths: 1, startDate: new Date().toISOString(),
    })
    const installments = await prisma.installment.findMany({ where: { dealId: deal.id }, orderBy: { dueDate: 'asc' } })
    return { deal, installments }
  }

  it('splits a plan without losing a cent', async () => {
    const { installments } = await planned()
    expect(installments.reduce((s, i) => s + Math.round(Number(i.amount) * 100), 0)).toBe(90_000)
  })

  it('cannot be overpaid by concurrent requests', async () => {
    const { deal, installments } = await planned()
    const first = installments[0]!
    const results = await Promise.allSettled(
      [1, 2, 3].map(() => pay(a, deal.id, Number(first.amount), { installmentId: first.id })),
    )
    expect(fulfilled(results)).toBe(1)
    const after = await prisma.installment.findUnique({ where: { id: first.id } })
    expect(after!.remainingAmount.toString()).toBe('0')
  })

  it('records a retried request once, even when concurrent', async () => {
    const { deal } = await planned()
    const key = `key-${run}-${++seq}`
    const [x, y] = await Promise.all([pay(a, deal.id, 50, { idempotencyKey: key }), pay(a, deal.id, 50, { idempotencyKey: key })])
    expect(x.id).toBe(y.id)
    expect(x.currency).toBe('EGP')
    expect(await prisma.payment.count({ where: { dealId: deal.id } })).toBe(1)
    await expect(pay(a, deal.id, 60, { idempotencyKey: key })).rejects.toThrow('already used')
  })

  it('completes only when the down payment is in too, and reopens on void', async () => {
    const { deal, installments } = await planned()
    let last = ''
    for (const i of installments) last = (await pay(a, deal.id, Number(i.amount), { installmentId: i.id })).id
    expect((await prisma.deal.findUnique({ where: { id: deal.id } }))!.status).not.toBe('COMPLETED')
    const down = await pay(a, deal.id, 100)
    expect((await prisma.deal.findUnique({ where: { id: deal.id } }))!.status).toBe('COMPLETED')
    const voids = await Promise.allSettled([1, 2].map(() => payments.voidPayment(a.actor, down.id, 'bounced')))
    expect(fulfilled(voids)).toBe(1)
    expect((await prisma.deal.findUnique({ where: { id: deal.id } }))!.status).toBe('PARTIALLY_PAID')
    expect(last).not.toBe('')
  })
})

describe('tenant isolation', () => {
  it('rejects another organization\'s unit, deal and user', async () => {
    const unit = await newUnit(a)
    const deal = await newDeal(a, (await newUnit(a)).id)
    await expect(reserve(b, unit.id)).rejects.toThrow('not found')
    await expect(pay(b, deal.id, 1)).rejects.toThrow('not found')
    await expect(deals.getDeal(b.actor, deal.id)).rejects.toThrow('not found')
    await expect(users.getUser(b.actor, a.actor.userId)).rejects.toThrow('Cross-tenant')
  })

  it('enforces row level security for browser roles', async () => {
    await newUnit(a)
    const seen = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('request.jwt.claim.sub', ${b.authUserId}, true)`
      await tx.$executeRawUnsafe('SET LOCAL ROLE authenticated')
      return tx.unit.count({ where: { organizationId: a.org.id } })
    })
    expect(seen).toBe(0)
    await expect(prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE authenticated')
      await tx.organization.update({ where: { id: a.org.id }, data: { name: 'x' } })
    })).rejects.toThrow()
  })
})

describe('invitations', () => {
  const input = (email: string) => ({ email, role: 'SALES_AGENT', firstName: 'N', lastName: 'M' }) as never

  it('invites through the provider, then activates exactly once', async () => {
    const email = `invitee-${run}@t.test`
    const user = await users.inviteUser(a.actor, input(email))
    expect(user.status).toBe('INVITED')
    const { authUserId } = (await prisma.user.findUnique({ where: { id: user.id } }))!
    identities.set('tok', authUserId!)
    await expect(users.setUserStatus(a.actor, user.id, 'ACTIVE')).rejects.toThrow('accepting')
    await expect(users.inviteUser(b.actor, input(email))).rejects.toThrow('already registered')
    await acceptInvite('tok', 'Passw0rd!')
    expect((await prisma.user.findUnique({ where: { id: user.id } }))!.status).toBe('ACTIVE')
    await expect(acceptInvite('tok', 'Passw0rd!')).rejects.toThrow('No pending invitation')
  })

  it('refuses an expired invitation', async () => {
    const user = await users.inviteUser(a.actor, input(`late-${run}@t.test`))
    const row = await prisma.user.update({ where: { id: user.id }, data: { invitedAt: new Date(Date.now() - 8 * 86_400_000) } })
    identities.set('late', row.authUserId!)
    await expect(acceptInvite('late', 'Passw0rd!')).rejects.toThrow('expired')
  })
})

describe('one payment over several installments', () => {
  it('fills the chosen one then the oldest, once, or nothing', async () => {
    const deal = await newDeal(a, (await newUnit(a)).id)
    await payments.createPaymentPlan(a.actor, {
      dealId: deal!.id, totalAmount: 1000, downPayment: 100, handoverAmount: 0,
      installmentCount: 3, frequencyMonths: 1, startDate: new Date().toISOString(),
    })
    const rows = () => prisma.installment.findMany({ where: { dealId: deal!.id }, orderBy: { dueDate: 'asc' } })
    const [, second] = await rows()
    const key = `split-${run}-0000`
    const send = () => pay(a, deal!.id, 500, { spread: true, installmentId: second!.id, idempotencyKey: key })
    await expect(pay(a, deal!.id, 1001, { spread: true })).rejects.toThrow('exceeds')
    expect(await prisma.payment.count({ where: { dealId: deal!.id } })).toBe(0)

    await Promise.all([send(), send()])
    await send()
    expect((await rows()).map((i) => Number(i.paidAmount))).toEqual([200, 300, 0])
    expect(await prisma.payment.count({ where: { dealId: deal!.id } })).toBe(2)
    await expect(pay(a, deal!.id, 400, { spread: true, idempotencyKey: key })).rejects.toThrow('already used')

    // What the installments cannot take (the down payment) stays on the deal and completes it.
    await pay(a, deal!.id, 500, { spread: true })
    expect((await rows()).every((i) => i.status === 'PAID')).toBe(true)
    expect((await prisma.deal.findUniqueOrThrow({ where: { id: deal!.id } })).status).toBe('COMPLETED')
  })
})

describe('company role permissions', () => {
  it('lets the owner decide, and nobody reach above themselves', async () => {
    const org = await makeOrg('perms')
    const person = async (role: 'SALES_MANAGER' | 'SALES_AGENT' | 'COMPANY_ADMIN') => {
      const u = await prisma.user.create({ data: { organizationId: org.org.id, email: `${role}-${run}@perms.test`, role, status: 'ACTIVE' } })
      return { ...org.actor, id: u.id, userId: u.id, role }
    }
    const [manager, agent, owner2] = [await person('SALES_MANAGER'), await person('SALES_AGENT'), await person('COMPANY_ADMIN')]
    const settings = async () => (await prisma.organization.findUniqueOrThrow({ where: { id: org.org.id } })).settings
    const signedIn = async <T extends { role: typeof manager.role }>(a: T) => ({ ...a, permissions: permissionsFor(a.role, await settings()) })

    expect(can(await signedIn(agent), 'payments', 'manage')).toBe(false)
    await perms.setRolePermissions(org.actor, 'SALES_AGENT', ['leads.read', 'collections.manage'])
    expect(can(await signedIn(agent), 'payments', 'manage')).toBe(true)
    expect(can(await signedIn(agent), 'leads', 'create')).toBe(false)
    await expect(perms.setRolePermissions(org.actor, 'COMPANY_ADMIN', [])).rejects.toThrow('owner')

    await perms.setRolePermissions(org.actor, 'SALES_MANAGER', ['leads.read', 'users.manage', 'permissions.manage'])
    const boss = await signedIn(manager)
    await expect(perms.setRolePermissions(boss, 'SALES_MANAGER', ['settings.manage'])).rejects.toThrow('own role')
    await expect(perms.setRolePermissions(boss, 'VIEWER', ['settings.manage'])).rejects.toThrow('do not have')
    await perms.setRolePermissions(boss, 'VIEWER', ['leads.read'])

    // User management must not be a way up.
    await expect(users.updateUser(boss, owner2.userId, { status: 'INACTIVE' })).rejects.toThrow('COMPANY_ADMIN')
    await expect(users.adminResetPassword(boss, owner2.userId, 'password-123')).rejects.toThrow('more access')
    await expect(users.setUserStatus(boss, owner2.userId, 'INACTIVE')).rejects.toThrow('more access')
    await expect(users.updateUser(boss, agent.userId, { role: 'COMPANY_ADMIN' })).rejects.toThrow('more access')
    await expect(users.updateUser(boss, manager.userId, { role: 'VIEWER' })).rejects.toThrow('own role')
    await expect(users.inviteUser(boss, { email: `x-${run}@perms.test`, role: 'ACCOUNTANT', firstName: 'a', lastName: 'b' })).rejects.toThrow('more access')

    // Back to defaults, and another company never notices.
    await perms.setRolePermissions(org.actor, 'SALES_AGENT', null)
    expect(can(await signedIn(agent), 'leads', 'create')).toBe(true)
    const other = await makeOrg('perms2')
    expect((await perms.getPermissions(other.actor)).roles.every((r) => !r.custom)).toBe(true)
  })
})

describe('collections summary', () => {
  it('splits late from expected and shows only the caller company', async () => {
    const org = await makeOrg('gamma')
    const deal = await newDeal(org, (await newUnit(org)).id)
    await payments.createPaymentPlan(org.actor, {
      dealId: deal!.id, totalAmount: 900, downPayment: 0, handoverAmount: 0,
      installmentCount: 3, frequencyMonths: 1, startDate: new Date().toISOString(),
    })
    const [late, today, later] = await prisma.installment.findMany({ where: { dealId: deal!.id }, orderBy: { dueDate: 'asc' } })
    const day = (n: number) => new Date(Date.now() + n * 86400000)
    await prisma.installment.update({ where: { id: late!.id }, data: { dueDate: day(-45) } })
    await prisma.installment.update({ where: { id: today!.id }, data: { dueDate: day(0) } })
    await prisma.installment.update({ where: { id: later!.id }, data: { dueDate: day(400) } })
    await pay(org, deal!.id, 100, { installmentId: late!.id })
    const s = await collectionsSummary(org.actor)
    expect(s.overdue).toEqual({ amount: 200, count: 1 })
    expect(s.aging.d60).toEqual({ amount: 200, count: 1 })
    expect(s.next30).toEqual({ amount: 300, count: 1 })
    expect(s.months.map((m) => m.amount)).toEqual([300])
    expect(s.projects).toEqual([{ name: 'P', overdue: 200, next30: 300 }])
    expect((await collectionsSummary((await makeOrg('delta')).actor)).projects).toEqual([])
  })
})

describe('follow-ups', () => {
  it('splits late from due this month, keeps agents and other companies out, and drops a messaged lead', async () => {
    const org = await makeOrg('follow')
    const deal = await newDeal(org, (await newUnit(org)).id)
    await payments.createPaymentPlan(org.actor, {
      dealId: deal!.id, totalAmount: 1000, downPayment: 0, handoverAmount: 0,
      installmentCount: 2, frequencyMonths: 1, startDate: new Date().toISOString(),
    })
    const [first] = await prisma.installment.findMany({ where: { dealId: deal!.id }, orderBy: { dueDate: 'asc' } })
    await prisma.installment.update({ where: { id: first!.id }, data: { dueDate: new Date(Date.now() - 45 * 86400000) } })
    const lead = await prisma.lead.create({ data: { organizationId: org.org.id, fullName: 'Quiet', phone: '01001234567', createdAt: new Date(Date.now() - 30 * 86400000) } })

    const before = await followUps(org.actor)
    expect(before.late).toMatchObject([{ name: 'C', amount: 500, count: 1 }])
    expect(before.leads).toMatchObject([{ name: 'Quiet' }])
    const agent = await followUps({ ...org.actor, id: 'nobody', userId: 'nobody', role: 'SALES_AGENT' })
    expect([agent.late, agent.due, agent.leads, agent.viewings]).toEqual([[], [], [], []])
    const stranger = await followUps((await makeOrg('follow2')).actor)
    expect([stranger.late, stranger.leads]).toEqual([[], []])

    const rules = [
      { id: 'a', name: 'Very late', kind: 'late', days: 40, minAmount: 400, message: 'm' },
      { id: 'b', name: 'Too late', kind: 'late', days: 60, message: 'm' },
      { id: 'c', name: 'Too small', kind: 'late', days: 1, minAmount: 501, message: 'm' },
      { id: 'd', name: 'Soon', kind: 'due', days: 45, message: 'm' },
      { id: 'e', name: 'Quiet 20', kind: 'leads', days: 20, message: 'm' },
      { id: 'f', name: 'Quiet 40', kind: 'leads', days: 40, message: 'm' },
    ]
    await prisma.organization.update({ where: { id: org.org.id }, data: { settings: { followUpRules: rules } } })
    expect((await followUps(org.actor)).custom.map((r) => r.rows.length)).toEqual([1, 0, 0, 1, 1, 0])
    expect((await followUps({ ...org.actor, id: 'nobody', userId: 'nobody', role: 'SALES_AGENT' })).custom.flatMap((r) => r.rows)).toEqual([])

    await logCommunication(org.actor, { leadId: lead.id, channel: 'WHATSAPP', direction: 'OUTBOUND', attachmentUrls: [], metadata: {} })
    expect((await followUps(org.actor)).leads).toEqual([])
  })
})

describe('cheque register', () => {
  const today = () => new Date().toISOString()
  const plan = async (o: Org) => {
    const deal = await newDeal(o, (await newUnit(o)).id)
    await payments.createPaymentPlan(o.actor, {
      dealId: deal!.id, totalAmount: 1000, downPayment: 0, handoverAmount: 0,
      installmentCount: 2, frequencyMonths: 1, startDate: today(),
    })
    const [first] = await prisma.installment.findMany({ where: { dealId: deal!.id }, orderBy: { dueDate: 'asc' } })
    return { dealId: deal!.id, installmentId: first!.id }
  }
  const give = (o: Org, ids: { dealId: string; installmentId: string }, chequeNumber: string, amount = 500) =>
    cheques.createCheque(o.actor, { ...ids, chequeNumber, bankName: 'NBE', amount, dueDate: today() })
  const move = (o: Org, id: string, status: string, extra: object = {}) =>
    cheques.setChequeStatus(o.actor, id, { status, ...extra } as never)
  const paid = async (dealId: string) =>
    Number((await prisma.payment.aggregate({ where: { dealId, status: 'COMPLETED' }, _sum: { amount: true } }))._sum.amount ?? 0)

  it('counts money only when the cheque clears, and only once', async () => {
    const ids = await plan(a)
    const c = await give(a, ids, `1-${run}`)
    await expect(move(a, c.id, 'CLEARED', { date: today() })).rejects.toThrow('wrongStatus')
    await move(a, c.id, 'DEPOSITED')
    expect(await paid(ids.dealId)).toBe(0)
    const results = await Promise.allSettled([1, 2, 3].map(() => move(a, c.id, 'CLEARED', { date: today() })))
    expect(fulfilled(results)).toBe(1)
    expect(await paid(ids.dealId)).toBe(500)
    const inst = await prisma.installment.findUniqueOrThrow({ where: { id: ids.installmentId } })
    expect(inst.status).toBe('PAID')

    // Voiding that payment sends the cheque back to the bank.
    const p = await prisma.payment.findFirstOrThrow({ where: { dealId: ids.dealId } })
    await payments.voidPayment(a.actor, p.id, 'bank took it back')
    expect((await prisma.cheque.findUniqueOrThrow({ where: { id: c.id } })).status).toBe('DEPOSITED')
    await move(a, c.id, 'BOUNCED', { reason: 'no funds' })
    expect(await paid(ids.dealId)).toBe(0)
  })

  it('refuses duplicates, more than is owed, and other companies', async () => {
    const ids = await plan(a)
    const c = await give(a, ids, `2-${run}`, 300)
    await expect(give(a, ids, `2-${run}`, 100)).rejects.toThrow('duplicate')
    await expect(give(a, ids, `3-${run}`, 201)).rejects.toThrow('exceedsBalance')
    await expect(give(b, ids, `4-${run}`, 100)).rejects.toThrow('not found')
    await expect(move(b, c.id, 'DEPOSITED')).rejects.toThrow('notFound')
    expect((await cheques.listCheques(b.actor, { page: 1, limit: 30 })).total).toBe(0)
  })

  it('replaces a bounced cheque', async () => {
    const ids = await plan(a)
    const c = await give(a, ids, `5-${run}`)
    await move(a, c.id, 'DEPOSITED')
    await move(a, c.id, 'BOUNCED', { reason: 'signature' })
    const next = await cheques.replaceCheque(a.actor, c.id, { chequeNumber: `6-${run}`, bankName: 'CIB', amount: 500, dueDate: today() })
    expect(next.installmentId).toBe(ids.installmentId)
    expect((await prisma.cheque.findUniqueOrThrow({ where: { id: c.id } })).status).toBe('REPLACED')
    await expect(move(a, c.id, 'DEPOSITED')).rejects.toThrow('wrongStatus')
  })
})

describe('company sales rules', () => {
  it('widens what agents read, never what they change, and caps their discount', async () => {
    const org = await makeOrg('sales')
    const orgId = org.org.id
    const user = (n: string) => prisma.user.create({ data: { organizationId: orgId, email: `${n}-${run}@sales.test`, role: 'SALES_AGENT', status: 'ACTIVE' } })
    const [a, b] = [await user('a'), await user('b')]
    const theirs = await prisma.lead.create({ data: { organizationId: orgId, fullName: 'Theirs', phone: '1', assignedAgentId: b.id } })
    const agent = { ...org.actor, id: a.id, userId: a.id, role: 'SALES_AGENT' as const }
    const open = { ...agent, sales: salesRules({ sales: { agentSeesAll: true, maxAgentDiscountPct: 5 } }) }
    const all = { page: 1, limit: 20 } as Parameters<typeof leads.listLeads>[1]

    // Asking for a colleague by id does not get around the rule.
    expect((await leads.listLeads(agent, { ...all, assignedAgentId: b.id })).data).toHaveLength(0)
    expect((await leads.listLeads(open, all)).data).toHaveLength(1)
    await expect(leads.updateLead(open, theirs.id, { fullName: 'Mine now' })).rejects.toThrow('not found')

    expect(() => assertDiscountAllowed(open, 5)).not.toThrow()
    expect(() => assertDiscountAllowed(open, 5.5)).toThrow('company limit')
    expect(() => assertDiscountAllowed({ ...open, role: 'SALES_MANAGER' }, 50)).not.toThrow()

    // A lead with nobody chosen follows the company's rule.
    const make = (data: object) => leads.createLead(org.actor, { fullName: 'N', phone: '2', source: 'OTHER', ...data } as never)
    expect((await make({})).assignedAgent).toBeNull()
    await prisma.organization.update({ where: { id: orgId }, data: { settings: { sales: { leadAssignment: 'ROUND_ROBIN' } } } })
    const picked = [(await make({})).assignedAgent?.id, (await make({})).assignedAgent?.id]
    expect(picked).toEqual([a.id, b.id])
  })
})

describe('company reservation rules', () => {
  it('limits agent holds and keeps an unapproved one from becoming a deal', async () => {
    const org = await makeOrg('holds')
    const orgId = org.org.id
    const u = await prisma.user.create({ data: { organizationId: orgId, email: `h-${run}@holds.test`, role: 'SALES_AGENT', status: 'ACTIVE' } })
    const rules = reservationRules({ reservations: { holdDays: 3, minDeposit: 1000, agentNeedsApproval: true } })
    const agent = { ...org.actor, id: u.id, userId: u.id, role: 'SALES_AGENT' as const, holds: rules }
    const unit = await prisma.unit.create({ data: { organizationId: orgId, projectId: org.project.id, unitNumber: 'H1', unitType: 'APARTMENT', price: 500000, status: 'AVAILABLE' } })
    const ask = { unitId: unit.id, customerId: org.customer.id, reservationAmount: 1000 }

    await expect(reservations.createReservation(agent, { ...ask, reservationAmount: 999 })).rejects.toThrow('deposit')
    await expect(reservations.createReservation(agent, { ...ask, expiresAt: new Date(Date.now() + 10 * 86_400_000).toISOString() })).rejects.toThrow('at most 3 days')

    const held = await reservations.createReservation(agent, ask)
    expect(held.awaitingApproval).toBe(true)
    expect(Math.round((held.expiresAt!.getTime() - Date.now()) / 86_400_000)).toBe(3)

    const sale = { unitId: unit.id, customerId: org.customer.id, reservationId: held.id, salePrice: 500000 } as never
    await expect(deals.createDeal(org.actor, sale)).rejects.toThrow('waiting for approval')
    await expect(reservations.approveReservation(agent, held.id)).rejects.toThrow('cannot approve')
    expect((await reservations.approveReservation(org.actor, held.id)).awaitingApproval).toBe(false)
    await expect(deals.createDeal(org.actor, sale)).resolves.toBeTruthy()
  })
})

describe('company collection rules', () => {
  it('honours grace days, totals late fees, and can refuse to redeposit', async () => {
    const org = await makeOrg('collect')
    const orgId = org.org.id
    const unit = await prisma.unit.create({ data: { organizationId: orgId, projectId: org.project.id, unitNumber: 'C1', unitType: 'APARTMENT', price: 100000, status: 'AVAILABLE' } })
    const deal = await deals.createDeal(org.actor, { unitId: unit.id, customerId: org.customer.id, salePrice: 100000 } as never)
    const plan = await payments.createPaymentPlan(org.actor, {
      dealId: deal!.id, totalAmount: 100000, downPayment: 0, installmentCount: 1, frequencyMonths: 1,
      startDate: new Date(Date.now() - 10 * 86_400_000).toISOString(),
    } as never)
    const id = plan!.installments[0]!.id
    const status = async () => (await prisma.installment.findUniqueOrThrow({ where: { id } })).status
    const set = (collections: object) => prisma.organization.update({ where: { id: orgId }, data: { settings: { collections } } })

    await payments.markOverdue()
    expect(await status()).toBe('OVERDUE')
    await set({ graceDays: 30 })
    await payments.markOverdue()
    expect(await status()).toBe('UPCOMING')

    const rules = collectionRules({ collections: { lateFeeType: 'PERCENT_PER_MONTH', lateFeeValue: 1.5, redepositBounced: false } })
    const actor = { ...org.actor, collections: rules }
    const summary = await collectionsSummary(actor)
    expect(summary.overdue.count).toBe(1)
    expect(summary.lateFees).toBe(1500)
    expect((await payments.listInstallments(actor, { dealId: deal!.id, page: 1, limit: 10 })).data[0]!.lateFee).toBe(1500)
    expect((await collectionsSummary({ ...actor, collections: { ...rules, graceDays: 30 } })).overdue.count).toBe(0)

    const cheque = await cheques.createCheque(actor, { dealId: deal!.id, chequeNumber: 'R1', bankName: 'B', amount: 5, dueDate: new Date().toISOString() })
    await cheques.setChequeStatus(actor, cheque.id, { status: 'DEPOSITED' } as never)
    await cheques.setChequeStatus(actor, cheque.id, { status: 'BOUNCED', reason: 'funds' } as never)
    await expect(cheques.setChequeStatus(actor, cheque.id, { status: 'DEPOSITED' } as never)).rejects.toThrow('noRedeposit')
  })
})

describe('company commission rules', () => {
  it('creates, follows the price, cancels with the deal, and limits who approves and pays', async () => {
    const org = await makeOrg('comm')
    const orgId = org.org.id
    const unit = await prisma.unit.create({ data: { organizationId: orgId, projectId: org.project.id, unitNumber: 'M1', unitType: 'APARTMENT', price: 100000, status: 'AVAILABLE' } })
    const paying = { ...org.actor, commissions: commissionRules({ commissions: { agentRate: 2, managerRate: 1 } }) }
    const deal = await deals.createDeal(paying, { unitId: unit.id, customerId: org.customer.id, salePrice: 100000 } as never)
    const get = () => prisma.commission.findFirstOrThrow({ where: { dealId: deal!.id } })
    // No manager on the deal, so no manager share.
    expect([Number((await get()).agentAmount), Number((await get()).totalAmount)]).toEqual([2000, 2000])
    await deals.updateDeal(org.actor, deal!.id, { salePrice: 90000 } as never)
    expect(Number((await get()).totalAmount)).toBe(1800)

    const rules = commissionRules({ commissions: { approverRoles: ['SALES_MANAGER'], payerRoles: ['ACCOUNTANT'] } })
    const accountant = { ...org.actor, role: 'ACCOUNTANT' as const, commissions: rules }
    const { id } = await get()
    await expect(commissions.updateCommissionStatus(accountant, id, { status: 'APPROVED' })).rejects.toThrow('this step')
    await commissions.updateCommissionStatus({ ...org.actor, commissions: rules }, id, { status: 'APPROVED' })
    await commissions.updateCommissionStatus(accountant, id, { status: 'PAYABLE' })

    await deals.updateDealStatus(org.actor, deal!.id, { status: 'CANCELLED' } as never)
    expect((await get()).status).toBe('CANCELLED')
  })
})

describe('deal from a reservation', () => {
  it('goes to the agent who reserved, and refuses another company\'s manager', async () => {
    const org = await makeOrg('conv')
    const agent = await prisma.user.create({ data: { organizationId: org.org.id, email: `conv-agent-${run}@t.test`, role: 'SALES_AGENT', status: 'ACTIVE', authUserId: crypto.randomUUID() } })
    const unit = await newUnit(org)
    const held = await reservations.createReservation({ ...org.actor, id: agent.id, userId: agent.id, role: 'SALES_AGENT' }, { unitId: unit.id, customerId: org.customer.id } as never)
    const input = { reservationId: held.id }
    await expect(newDeal(org, unit.id, { ...input, managerId: a.actor.id })).rejects.toThrow('Manager not found')
    const deal = await newDeal(org, unit.id, input)
    expect(deal!.agentId).toBe(agent.id)
  })
})

describe('reversed payments', () => {
  it('leave revenue, and the list filters by method and day', async () => {
    const org = await makeOrg('rev')
    const unit = await newUnit(org)
    const deal = await newDeal(org, unit.id)
    await pay(org, deal!.id, 100)
    const bad = await pay(org, deal!.id, 40, { method: 'CARD' })
    await payments.voidPayment(org.actor, bad.id, 'typed twice')

    expect((await analytics.getFinancialSummary(org.actor, {} as never)).payments.total).toBe(100)
    const day = new Date().toISOString().slice(0, 10)
    const list = (q: object) => payments.listPayments(org.actor, { page: 1, limit: 20, ...q } as never)
    expect((await list({ method: 'CARD' })).total).toBe(1)
    expect((await list({ from: day, to: day })).total).toBe(2)
    expect((await list({ to: '2000-01-01' })).total).toBe(0)
  })
})

describe('rescheduling installments', () => {
  it('changes nothing until someone allowed approves it, and keeps the total', async () => {
    const org = await makeOrg('resched')
    const deal = await newDeal(org, (await newUnit(org)).id)
    await payments.createPaymentPlan(org.actor, { dealId: deal!.id, totalAmount: 1000, downPayment: 100, installmentCount: 3, frequencyMonths: 1, startDate: new Date().toISOString() } as never)
    const insts = () => prisma.installment.findMany({ where: { dealId: deal!.id }, orderBy: { dueDate: 'asc' } })
    const [one, two] = await insts()
    const later = new Date(Date.now() + 200 * 86400000).toISOString()
    const change = (i: typeof one, amount: number, dueDate = i!.dueDate.toISOString()) => ({ installmentId: i!.id, amount, dueDate })

    const rules = collectionRules({ collections: { rescheduleApproverRoles: ['ACCOUNTANT'] } })
    const clerk = { ...org.actor, id: 'clerk', role: 'SALES_MANAGER' as const, collections: rules }
    const accountant = { ...org.actor, id: 'acct', role: 'ACCOUNTANT' as const, collections: rules }
    const ask = (changes: unknown[]) => reschedules.requestReschedule(clerk, { dealId: deal!.id, reason: 'salary late', changes } as never)

    await expect(ask([change(one, 200)])).rejects.toThrow('same total')
    const request = await ask([change(one, 200, later), change(two, 400)])
    await expect(ask([change(two, 300, later)])).rejects.toThrow('already')
    await expect(reschedules.decideReschedule(clerk, request.id, true)).rejects.toThrow('approval')
    await expect(reschedules.decideReschedule(b.actor, request.id, true)).rejects.toThrow('not found')
    expect(Number((await insts())[0]!.amount)).toBe(300)

    await reschedules.decideReschedule(accountant, request.id, true)
    const after = await prisma.installment.findUniqueOrThrow({ where: { id: one!.id } })
    expect([Number(after.amount), Number(after.remainingAmount), after.dueDate.toISOString()]).toEqual([200, 200, later])
    await expect(payments.updateInstallment(accountant, one!.id, { amount: 1 })).rejects.toThrow('reschedule')

    // A payment made after the request blocks the approval.
    const stale = await ask([change(two, 300), change(after, 300)])
    await pay(org, deal!.id, 400, { installmentId: two!.id })
    await expect(reschedules.decideReschedule(accountant, stale.id, true)).rejects.toThrow('changed after')
  })
})

describe('refunds', () => {
  it('pays back only on a cancelled deal, never more than was paid, and leaves revenue', async () => {
    const org = await makeOrg('refund')
    const unit = await newUnit(org)
    const deal = await newDeal(org, unit.id)
    await payments.createPaymentPlan(org.actor, { dealId: deal!.id, totalAmount: 1000, downPayment: 100, installmentCount: 3, frequencyMonths: 1, startDate: new Date().toISOString() } as never)
    const paid = await pay(org, deal!.id, 400)
    const give = (amount: number) => refunds.recordRefund(org.actor, { dealId: deal!.id, amount, method: 'CASH', reason: 'pulled out', paidAt: new Date().toISOString() } as never)

    await expect(give(100)).rejects.toThrow('Cancel the deal')
    await deals.updateDealStatus(org.actor, deal!.id, { status: 'CANCELLED' } as never)
    expect(await prisma.installment.count({ where: { dealId: deal!.id, status: { not: 'CANCELLED' } } })).toBe(0)

    const first = await give(300)
    await expect(give(101)).rejects.toThrow('more than')
    await expect(payments.voidPayment(org.actor, paid.id, 'oops')).rejects.toThrow('already refunded')
    const total = async () => (await analytics.getFinancialSummary(org.actor, {} as never)).payments.total
    expect(await total()).toBe(100)

    await expect(refunds.voidRefund(b.actor, first.id, 'not mine')).rejects.toThrow('not found')
    await refunds.voidRefund(org.actor, first.id, 'typed wrong')
    expect(await total()).toBe(400)
  })
})

describe('documents', () => {
  it('stores files on a client or a deal, and keeps agents to their own', async () => {
    const org = await makeOrg('docs')
    const deal = await newDeal(org, (await newUnit(org)).id)
    const put = (actor: AuthUser, relatedType: 'CUSTOMER' | 'DEAL', relatedId: string) =>
      documents.uploadDocument(actor, { relatedType, relatedId, name: 'id.pdf' }, Buffer.from('x'), 'application/pdf', 'id.pdf')

    const onClient = await put(org.actor, 'CUSTOMER', org.customer.id)
    await put(org.actor, 'DEAL', deal!.id)
    expect((await documents.listDocumentsForEntity(org.actor, 'DEAL', deal!.id))).toHaveLength(1)

    const agent: AuthUser = { ...org.actor, id: crypto.randomUUID(), role: 'SALES_AGENT' }
    await expect(documents.listDocumentsForEntity(agent, 'CUSTOMER', org.customer.id)).rejects.toThrow('not found')
    await expect(documents.getDocumentDownloadUrl(agent, onClient.id, { expiresIn: 60 })).rejects.toThrow('not found')
    await expect(documents.listDocuments(agent, { page: 1, limit: 20 })).rejects.toThrow('required')
    await expect(documents.getDocumentDownloadUrl(b.actor, onClient.id, { expiresIn: 60 })).rejects.toThrow('not found')

    const spare = await prisma.customer.create({ data: { organizationId: org.org.id, fullName: 'S', phone: '2' } })
    await put(org.actor, 'CUSTOMER', spare.id)
    await expect(customers.deleteCustomer(org.actor, spare.id)).rejects.toThrow('documents')
  })
})

describe('reservation form', () => {
  it('carries the client, unit and company terms, inside one company only', async () => {
    const org = await makeOrg('form')
    await prisma.customer.update({ where: { id: org.customer.id }, data: { idNumber: '29001011234567' } })
    await prisma.organization.update({ where: { id: org.org.id }, data: { settings: { reservations: { formTerms: 'بند ١' } } } })
    const unit = await newUnit(org)
    const r = await reservations.createReservation(org.actor, { unitId: unit.id, customerId: org.customer.id } as never)
    const form = await reservations.getReservation(org.actor, r.id)
    expect(form).toMatchObject({ terms: 'بند ١', customer: { idNumber: '29001011234567' }, company: { currency: 'EGP' } })
    expect(form).not.toHaveProperty('organization')
    await expect(reservations.getReservation(b.actor, r.id)).rejects.toThrow('not found')
  })
})

describe('paper templates', () => {
  it('fills the built-in contract, refuses a broken file and keeps companies apart', async () => {
    const org = await makeOrg('paper')
    await prisma.customer.update({ where: { id: org.customer.id }, data: { idNumber: '29001011234567' } })
    const deal = await newDeal(org, (await newUnit(org)).id)
    await payments.createPaymentPlan(org.actor, { dealId: deal!.id, totalAmount: 1000, downPayment: 100, installmentCount: 3, frequencyMonths: 1, startDate: new Date().toISOString() } as never)
    const text = (file: Buffer) => new PizZip(file).file('word/document.xml')!.asText()

    const { file } = await templates.fillContract(org.actor, deal!.id)
    expect(text(file)).toContain('29001011234567')
    expect(text(file)).toContain('القسط 3')
    expect(text(file)).not.toMatch(/\{|undefined|null/)
    await expect(templates.fillContract(b.actor, deal!.id)).rejects.toThrow('not found')

    const broken = new PizZip(defaultContract())
    broken.file('word/document.xml', broken.file('word/document.xml')!.asText().replace('{client_name}', '{client_name'))
    await expect(templates.saveTemplate(org.actor, 'contract', broken.generate({ type: 'nodebuffer' }), 'x.docx')).rejects.toThrow('tags')
    await templates.saveTemplate(org.actor, 'reservation', defaultContract(), 'mine.docx')
    expect((await templates.listTemplates(org.org.id)).reservation?.name).toBe('mine.docx')
    expect((await templates.listTemplates(b.org.id)).reservation).toBeNull()
  })
})

describe('buyer portal', () => {
  it('shows a buyer only their own deals, and locks after five wrong tries', async () => {
    const org = await makeOrg('portal')
    await expect(portal.createLink(org.actor, org.customer.id)).rejects.toThrow('national ID')
    await prisma.customer.update({ where: { id: org.customer.id }, data: { idNumber: '29001011234567' } })
    const deal = await newDeal(org, (await newUnit(org)).id)
    const other = await prisma.customer.create({ data: { organizationId: org.org.id, fullName: 'Other', phone: '9', idNumber: '11111111111111' } })
    const theirs = await deals.createDeal(org.actor, { unitId: (await newUnit(org)).id, customerId: other.id, salePrice: 500 } as never)
    const file = await documents.uploadDocument(org.actor, { relatedType: 'DEAL', relatedId: theirs!.id, name: 'x.pdf' }, Buffer.from('x'), 'application/pdf', 'x.pdf')

    const { token } = await portal.createLink(org.actor, org.customer.id)
    const seen = await portal.statement(token, '٢٣٤٥٦٧')
    expect(seen.deals.map((d) => d.dealNumber)).toEqual([deal!.dealNumber])
    expect(JSON.stringify(seen)).not.toMatch(/commission|agentId|notes/)
    await expect(portal.documentUrl(token, '234567', file.id)).rejects.toThrow('not found')

    await expect(portal.createLink(b.actor, org.customer.id)).rejects.toThrow('not found')
    const agent: AuthUser = { ...org.actor, id: crypto.randomUUID(), role: 'SALES_AGENT' }
    await expect(portal.createLink(agent, org.customer.id)).rejects.toThrow('not found')

    for (let i = 0; i < 5; i++) await expect(portal.statement(token, '000000')).rejects.toThrow('do not match')
    await expect(portal.statement(token, '234567')).rejects.toThrow('no longer valid')

    const { token: fresh } = await portal.createLink(org.actor, org.customer.id)
    await portal.statement(fresh, '234567')
    await portal.revokeLink(org.actor, org.customer.id)
    await expect(portal.statement(fresh, '234567')).rejects.toThrow('no longer valid')
  })
})
