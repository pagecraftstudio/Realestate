import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import ExcelJS from 'exceljs'
import { z } from 'zod'

const { identities } = vi.hoisted(() => ({ identities: new Map<string, string>() }))
vi.mock('../src/lib/supabase.js', async (load) => ({
  ...(await load<object>()),
  verifySupabaseToken: async (t: string) => (identities.has(t) ? { id: identities.get(t) } : null),
}))

import { buildApp, markOverdue } from '../src/main.js'
import { prisma } from '../src/lib/prisma.js'

const run = `i${Date.now().toString(36)}`
let app: Awaited<ReturnType<typeof buildApp>>
let orgId: string
let otherId: string

async function staff(token: string, organizationId: string, role: 'COMPANY_ADMIN' | 'VIEWER') {
  const authUserId = crypto.randomUUID()
  await prisma.user.create({ data: { organizationId, email: `${token}-${run}@t.test`, role, status: 'ACTIVE', authUserId } })
  identities.set(token, authUserId)
}

/** Fills the downloaded template the way a person would. */
async function filled(lang: 'en' | 'ar', rows: { projects?: unknown[][]; units?: unknown[][]; clients?: unknown[][]; deals?: unknown[][]; installments?: unknown[][] }) {
  const res = await app.inject({ method: 'GET', url: `/api/v1/import/template?lang=${lang}`, headers: { authorization: 'Bearer imp' } })
  expect(res.statusCode).toBe(200)
  const book = new ExcelJS.Workbook()
  await book.xlsx.load(res.rawPayload as unknown as ArrayBuffer)
  const [projects, units, clients, deals, installments] = book.worksheets
  deals!.addRows(rows.deals ?? [])
  installments!.addRows(rows.installments ?? [])
  projects!.addRows(rows.projects ?? [])
  units!.addRows(rows.units ?? [])
  clients!.addRows(rows.clients ?? [])
  return Buffer.from(await book.xlsx.writeBuffer())
}

function upload(file: Buffer, commit: boolean, token = 'imp') {
  const b = 'ablajboundary'
  const payload = Buffer.concat([
    Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="file"; filename="a.xlsx"\r\nContent-Type: application/octet-stream\r\n\r\n`),
    file,
    Buffer.from(`\r\n--${b}--\r\n`),
  ])
  return app.inject({
    method: 'POST', url: `/api/v1/import${commit ? '?commit=true' : ''}`, payload,
    headers: { authorization: `Bearer ${token}`, 'content-type': `multipart/form-data; boundary=${b}` },
  })
}

beforeAll(async () => {
  app = await buildApp()
  orgId = (await prisma.organization.create({ data: { name: run, slug: run } })).id
  otherId = (await prisma.organization.create({ data: { name: 'o', slug: `${run}-o` } })).id
  await staff('imp', orgId, 'COMPANY_ADMIN')
  await staff('impviewer', orgId, 'VIEWER')
  await prisma.project.create({ data: { organizationId: otherId, name: 'Theirs' } })
})
afterAll(async () => { await app.close(); await prisma.$disconnect() })

const good = {
  projects: [['Palm', 'Dev', 'Cairo', 'Maadi']],
  units: [
    ['Palm', 'A', 2, '01', 'Villa', 120.5, 3, 2, '1,500,000.50', ''],
    ['palm', 'A', '٣', '02', 'شقة', '', '', '', '٢٠٠٠٠٠٠', 'مباع'],
  ],
  clients: [['Sara', 1001234567, '', 'Cairo', ''], ['Sara again', '+20 100 123 4567', '', '', '']],
}

describe('excel import', () => {
  it('previews without saving, then saves once', async () => {
    const file = await filled('en', good)
    const preview = (await upload(file, false)).json()
    expect(preview.errors).toEqual([])
    expect(preview.summary).toMatchObject({ projects: 1, buildings: 1, units: 2, clients: 1, totalValue: '3500000.50' })
    expect(preview.skipped).toEqual([{ sheet: 'clients', row: 3, code: 'exists', value: 'Sara again' }])
    expect(await prisma.unit.count({ where: { organizationId: orgId } })).toBe(0)

    const saved = await Promise.all([upload(file, true), upload(file, true)])
    expect(saved.map((r) => r.json().imported).sort()).toEqual([false, true])
    const units = await prisma.unit.findMany({ where: { organizationId: orgId }, include: { floor: true }, orderBy: { unitNumber: 'asc' } })
    expect(units.map((u) => [u.unitNumber, u.floor!.floorNumber, u.unitType, u.status, u.price.toString()])).toEqual([
      ['01', 2, 'VILLA', 'AVAILABLE', '1500000.5'],
      ['02', 3, 'APARTMENT', 'SOLD', '2000000'],
    ])
    const clients = await prisma.customer.findMany({ where: { organizationId: orgId } })
    // Imported records must be usable in offers, reservations and deals, which validate ids as cuid.
    for (const { id } of [...units, ...clients]) expect(z.string().cuid().safeParse(id).success).toBe(true)
    expect(clients.map((c) => c.phone)).toEqual(['01001234567'])
    expect(await prisma.auditLog.count({ where: { organizationId: orgId, entityType: 'import' } })).toBe(1)
  })

  it('saves nothing when one row is wrong, and cannot use another company\'s project', async () => {
    const file = await filled('ar', {
      units: [['Palm', '', '', '9', '', '', '', '', 100, ''], ['Theirs', '', '', '1', '', '', '', '', 0, 'reserved']],
    })
    const res = (await upload(file, true)).json()
    expect(res.imported).toBe(false)
    expect(res.errors.map((e: { code: string }) => e.code)).toEqual(['unknownProject', 'badPrice', 'unknownStatus'])
    expect(await prisma.unit.count({ where: { organizationId: orgId } })).toBe(2)
    expect(await prisma.unit.count({ where: { organizationId: otherId } })).toBe(0)
  })

  it('rejects a file that is not Excel, and a viewer', async () => {
    expect((await upload(Buffer.from('not excel'), false)).json()).toEqual({ error: 'invalidFile' })
    expect((await upload(Buffer.from('x'), false, 'impviewer')).statusCode).toBe(403)
  })

  it('undoes an import only while nothing in it has been used or edited', async () => {
    const post = (url: string, token = 'imp') => app.inject({ method: 'POST', url, headers: { authorization: `Bearer ${token}` } })
    const history = async () =>
      (await app.inject({ method: 'GET', url: '/api/v1/import/history', headers: { authorization: 'Bearer imp' } })).json()
    const before = await prisma.unit.count({ where: { organizationId: orgId } })
    const file = await filled('en', {
      projects: [['Undo']],
      units: [['Undo', 'B', 1, '1', '', '', '', '', 500, '']],
      clients: [['Omar', '01112223334', '', '', '']],
    })
    expect((await upload(file, true)).json().imported).toBe(true)
    const [latest] = await history()
    expect(latest.counts).toMatchObject({ projects: 1, buildings: 1, units: 1, clients: 1 })
    const url = `/api/v1/import/${latest.id}/undo`
    expect((await post(url, 'impviewer')).statusCode).toBe(403)

    const unit = await prisma.unit.findFirstOrThrow({ where: { organizationId: orgId, project: { name: 'Undo' } } })
    const extra = await prisma.unit.create({
      data: { organizationId: orgId, projectId: unit.projectId, unitNumber: 'by-hand', price: 1 },
    })
    expect((await post(url)).json()).toEqual({ error: 'inUse' })
    await prisma.unit.delete({ where: { id: extra.id } })

    await prisma.unit.update({ where: { id: unit.id }, data: { price: 600 } })
    expect((await post(url)).json()).toEqual({ error: 'changed' })
    // Put it back exactly as imported, then undo.
    await prisma.unit.update({ where: { id: unit.id }, data: { price: 500, updatedAt: unit.createdAt } })
    expect((await post(url)).json()).toEqual({ undone: true })
    expect(await prisma.unit.count({ where: { organizationId: orgId } })).toBe(before)
    expect(await prisma.project.count({ where: { organizationId: orgId, name: 'Undo' } })).toBe(0)
    expect(await prisma.customer.count({ where: { organizationId: orgId, fullName: 'Omar' } })).toBe(0)
    expect((await history()).map((i: { id: string }) => i.id)).not.toContain(latest.id)
    expect((await post(url)).statusCode).toBe(404)
  })

  it('loads sales with their schedules so the totals match, and can undo them', async () => {
    const auth = { authorization: 'Bearer imp' }
    const setup = await filled('en', {
      projects: [['Sales']],
      units: [['Sales', '', '', 'S1', '', '', '', '', 1000, ''], ['Sales', '', '', 'S2', '', '', '', '', 2000, '']],
      clients: [['Hany', '01555000111', '', '', '']],
    })
    expect((await upload(setup, true)).json().imported).toBe(true)

    // Units and client already saved: the second file holds only the sales.
    const wrong = await filled('en', {
      deals: [['Sales', '', 'S1', '01555000111', '', '', '']],
      installments: [['Sales', '', 'S1', '2020-01-01', 900, '', '']],
    })
    const bad = (await upload(wrong, true)).json()
    expect(bad.errors.map((e: { code: string }) => e.code)).toEqual(['scheduleTotal'])

    const file = await filled('ar', {
      deals: [['Sales', '', 'S1', '+20 155 500 0111', '', '', '15/01/2026'], ['Sales', '', 'S2', '01555000111', 2000, 500, '']],
      installments: [
        ['Sales', '', 'S1', '01/02/2026', 400, 400, '01/02/2026'],
        ['Sales', '', 'S1', '01/03/2026', 600, 100.5, '05/03/2026'],
        ['Sales', '', 'S1', '01/04/2026', 0.01, '', ''],
        ['Sales', '', 'S2', '2099-01-01', 1500, 1500, '2026-01-01'],
      ],
    })
    expect((await upload(file, true)).json().errors.map((e: { code: string }) => e.code)).toEqual(['scheduleTotal'])

    const fixed = await filled('en', {
      deals: [['Sales', '', 'S1', '01555000111', '', '', '15/01/2026'], ['Sales', '', 'S2', '01555000111', 2000, 500, '']],
      installments: [
        ['Sales', '', 'S1', '01/02/2026', 400, 400, '01/02/2026'],
        ['Sales', '', 'S1', '01/03/2026', 600, 100.5, '05/03/2026'],
        ['Sales', '', 'S2', '2099-01-01', 1500, 1500, '2026-01-01'],
      ],
    })
    const done = (await upload(fixed, true)).json()
    expect(done.imported).toBe(true)
    expect(done.summary).toMatchObject({ deals: 2, installments: 3, dealsValue: '2500.00', paidValue: '2000.50' })
    const deals = await prisma.deal.findMany({
      where: { organizationId: orgId }, orderBy: { netSaleValue: 'asc' },
      include: { unit: true, payments: true, paymentPlan: { include: { installments: { orderBy: { dueDate: 'asc' } } } } },
    })
    expect(deals.map((d) => [d.unit.unitNumber, d.status, d.unit.status, d.payments.reduce((n, p) => n + Number(p.amount), 0)])).toEqual([
      ['S1', 'PARTIALLY_PAID', 'CONTRACTED', 500.5],
      ['S2', 'COMPLETED', 'SOLD', 1500],
    ])
    expect(deals[0]!.paymentPlan!.installments.map((i) => [i.status, i.remainingAmount.toString()])).toEqual([['PAID', '0'], ['OVERDUE', '499.5']])
    expect(new Set(deals.map((d) => d.dealNumber)).size).toBe(2)

    // The daily job marks a late installment without making it look edited, so undo still works.
    const late = deals[0]!.paymentPlan!.installments[1]!
    await prisma.installment.update({ where: { id: late.id }, data: { status: 'PARTIALLY_PAID', updatedAt: late.updatedAt } })
    await markOverdue()
    const marked = await prisma.installment.findUniqueOrThrow({ where: { id: late.id } })
    expect([marked.status, marked.overdueDays > 0, marked.updatedAt.getTime()]).toEqual(['OVERDUE', true, late.updatedAt.getTime()])

    // Uploading again adds nothing.
    expect((await upload(fixed, true)).json().imported).toBe(false)

    const [latest] = (await app.inject({ method: 'GET', url: '/api/v1/import/history', headers: auth })).json()
    const undo = () => app.inject({ method: 'POST', url: `/api/v1/import/${latest.id}/undo`, headers: auth })
    // A payment recorded by hand on an imported deal blocks the undo.
    const inst = deals[0]!.paymentPlan!.installments[1]!
    const paid = await app.inject({
      method: 'POST', url: '/api/v1/payments', headers: auth,
      payload: { dealId: deals[0]!.id, installmentId: inst.id, amount: 1, method: 'CASH', paidAt: new Date().toISOString() },
    })
    expect(paid.statusCode).toBe(201)
    expect((await undo()).json()).toEqual({ error: 'inUse' })
    await prisma.payment.delete({ where: { id: paid.json().id } })
    await prisma.installment.update({ where: { id: inst.id }, data: { paidAmount: inst.paidAmount, remainingAmount: inst.remainingAmount, updatedAt: inst.createdAt } })
    await prisma.deal.update({ where: { id: deals[0]!.id }, data: { updatedAt: deals[0]!.createdAt } })

    expect((await undo()).json()).toEqual({ undone: true })
    expect(await prisma.deal.count({ where: { organizationId: orgId } })).toBe(0)
    expect(await prisma.installment.count({ where: { organizationId: orgId } })).toBe(0)
    const units = await prisma.unit.findMany({ where: { organizationId: orgId, project: { name: 'Sales' } } })
    expect(units.map((u) => u.status)).toEqual(['AVAILABLE', 'AVAILABLE'])
  })
})
