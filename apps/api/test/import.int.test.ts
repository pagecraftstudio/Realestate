import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import ExcelJS from 'exceljs'
import { z } from 'zod'

const { identities } = vi.hoisted(() => ({ identities: new Map<string, string>() }))
vi.mock('../src/lib/supabase.js', async (load) => ({
  ...(await load<object>()),
  verifySupabaseToken: async (t: string) => (identities.has(t) ? { id: identities.get(t) } : null),
}))

import { buildApp } from '../src/main.js'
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
async function filled(lang: 'en' | 'ar', rows: { projects?: unknown[][]; units?: unknown[][]; clients?: unknown[][] }) {
  const res = await app.inject({ method: 'GET', url: `/api/v1/import/template?lang=${lang}`, headers: { authorization: 'Bearer imp' } })
  expect(res.statusCode).toBe(200)
  const book = new ExcelJS.Workbook()
  await book.xlsx.load(res.rawPayload as unknown as ArrayBuffer)
  const [projects, units, clients] = book.worksheets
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
    expect(preview.summary).toEqual({ projects: 1, buildings: 1, units: 2, clients: 1, totalValue: '3500000.50' })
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
    expect(latest.counts).toEqual({ projects: 1, buildings: 1, units: 1, clients: 1 })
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
})
