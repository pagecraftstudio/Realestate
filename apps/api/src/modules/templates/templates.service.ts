import Docxtemplater from 'docxtemplater'
import PizZip from 'pizzip'
import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { lockOrgSettings } from '../../lib/org-settings.js'
import { uploadFile, downloadFile, deleteFile, MAX_FILE_SIZE_BYTES } from '../../lib/storage.js'
import { getDeal } from '../deals/deals.service.js'
import { getReservation } from '../reservations/reservations.service.js'
import type { AuthUser } from '../../types/auth.js'
import { defaultContract } from './default-contract.js'

export const KINDS = ['contract', 'reservation'] as const
export type Kind = (typeof KINDS)[number]
export const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export class TemplateError extends Error {
  constructor(msg: string, readonly statusCode = 400) { super(msg); this.name = 'TemplateError' }
}

type Saved = Partial<Record<Kind, { name: string; uploadedAt: string }>>
const keyOf = (organizationId: string, kind: Kind) => `orgs/${organizationId}/templates/${kind}.docx`

export async function listTemplates(organizationId: string) {
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { settings: true } })
  const saved = (org.settings as { templates?: Saved } | null)?.templates ?? {}
  return { contract: saved.contract ?? null, reservation: saved.reservation ?? null }
}

const DOTS = '........................'

function render(file: Buffer, data: Record<string, unknown>): Buffer {
  const zip = new PizZip(file)
  if (!zip.files['word/document.xml']) throw new TemplateError('Upload a Word file (.docx)')
  const unpacked = Object.values(zip.files).reduce((n, f) => n + ((f as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0), 0)
  if (unpacked > 40 * 1024 * 1024) throw new TemplateError('The file is too large once opened')
  // Anything the app does not know stays as dots, to be filled in by hand.
  const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true, nullGetter: (part) => (part.module ? '' : DOTS) })
  doc.render(data)
  return doc.getZip().generate({ type: 'nodebuffer' }) as Buffer
}

export async function saveTemplate(actor: AuthUser, kind: Kind, file: Buffer, name: string) {
  if (!file.length || file.length > MAX_FILE_SIZE_BYTES) throw new TemplateError('The file must be a .docx up to 4 MB')
  try {
    render(file, {})
  } catch (error) {
    if (error instanceof TemplateError) throw error
    const bad = (error as { properties?: { errors?: { properties?: { xtag?: string } }[] } }).properties?.errors?.map((e) => e.properties?.xtag).filter(Boolean)
    throw new TemplateError(bad?.length ? `Check these tags in the file: ${bad.join(', ')}` : 'This file could not be read. Save it again as .docx and check its { } tags.')
  }
  await uploadFile({ key: keyOf(actor.organizationId, kind), body: file, mimeType: DOCX, organizationId: actor.organizationId, upsert: true })
  await setSaved(actor, kind, { name: name.slice(0, 200), uploadedAt: new Date().toISOString() })
  return listTemplates(actor.organizationId)
}

async function setSaved(actor: AuthUser, kind: Kind, value: { name: string; uploadedAt: string } | null) {
  await prisma.$transaction(async (tx) => {
    const current = await lockOrgSettings(tx, actor.organizationId)
    const templates = { ...(current['templates'] as Saved | undefined) }
    if (value) templates[kind] = value
    else delete templates[kind]
    await tx.organization.update({ where: { id: actor.organizationId }, data: { settings: { ...current, templates } as Prisma.InputJsonObject } })
  })
  await writeAudit(prisma, actor, 'UPDATE', 'organization', actor.organizationId)
}

export async function removeTemplate(actor: AuthUser, kind: Kind) {
  await setSaved(actor, kind, null)
  await deleteFile(keyOf(actor.organizationId, kind))
  return listTemplates(actor.organizationId)
}

/** The company's file, or the built-in one; reservation forms have a built-in page instead. */
export async function templateFile(organizationId: string, kind: Kind): Promise<Buffer> {
  if ((await listTemplates(organizationId))[kind]) return downloadFile(keyOf(organizationId, kind))
  if (kind === 'contract') return defaultContract()
  throw new TemplateError('No template uploaded', 404)
}

const money = (v: unknown) => (v == null ? null : Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
const day = (v: Date | null | undefined) => (v ? v.toLocaleDateString('en-GB', { timeZone: 'Africa/Cairo' }) : null)
const num = (v: unknown) => (v == null ? null : String(Number(v)))
const UNIT_TYPES: Record<string, string> = {
  APARTMENT: 'شقة', VILLA: 'فيلا', TOWNHOUSE: 'تاون هاوس', DUPLEX: 'دوبلكس', PENTHOUSE: 'بنتهاوس', STUDIO: 'ستوديو',
  OFFICE: 'مكتب', SHOP: 'محل', WAREHOUSE: 'مخزن', LAND_PLOT: 'أرض', OTHER: 'أخرى',
}

async function partyData(organizationId: string, customerId: string, unitId: string) {
  const [org, c, u] = await Promise.all([
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    prisma.customer.findFirstOrThrow({ where: { id: customerId, organizationId } }),
    prisma.unit.findFirstOrThrow({ where: { id: unitId, organizationId }, include: { project: true, building: true, floor: true } }),
  ])
  return {
    company_name: org.name, company_address: org.address, company_phone: org.phone, currency: org.currency, today: day(new Date()),
    client_name: c.fullName, client_id: c.idNumber, client_phone: c.phone, client_email: c.email, client_nationality: c.nationality,
    client_address: [c.address, c.city].filter(Boolean).join('، ') || null,
    project: u.project.name, unit_number: u.unitNumber, unit_type: UNIT_TYPES[u.unitType] ?? u.unitType,
    building: u.building?.name, floor: u.floor?.label ?? num(u.floor?.floorNumber), area: num(u.area), built_up_area: num(u.builtUpArea),
    price: money(u.price),
  }
}

/** The contract states the down payment on its own line, so its list of "the rest" must not repeat it. */
export function afterDownPayment<T extends { amount: unknown }>(rows: T[], downPayment: unknown): T[] {
  const down = Number(downPayment ?? 0)
  const at = down > 0 ? rows.findIndex((row) => Number(row.amount) === down) : -1
  return rows.filter((_, i) => i !== at)
}

export async function fillContract(actor: AuthUser, dealId: string) {
  const deal = await getDeal(actor, dealId) // ownership and permission scope
  if (deal.status === 'CANCELLED') throw new TemplateError('This deal is cancelled', 409)
  const data = {
    ...(await partyData(actor.organizationId, deal.customerId, deal.unitId)),
    installments: afterDownPayment(deal.installments.filter((i) => i.status !== 'CANCELLED'), deal.paymentPlan?.downPayment)
      .map((i, n) => ({ n: n + 1, due_date: day(i.dueDate), amount: money(i.amount) })),
    deal_number: deal.dealNumber, sale_price: money(deal.netSaleValue), down_payment: money(deal.paymentPlan?.downPayment),
  }
  return { file: render(await templateFile(actor.organizationId, 'contract'), data), name: `contract-${deal.dealNumber}.docx` }
}

export async function fillReservation(actor: AuthUser, reservationId: string) {
  const r = await getReservation(actor, reservationId)
  if (r.status !== 'ACTIVE') throw new TemplateError('This reservation is no longer active', 409)
  const data = {
    ...(await partyData(actor.organizationId, r.customerId, r.unitId)),
    reservation_date: day(r.reservationDate), expires_on: day(r.expiresAt), deposit: money(r.reservationAmount), terms: r.terms || null,
  }
  return { file: render(await templateFile(actor.organizationId, 'reservation'), data), name: `reservation-${r.unit.unitNumber}.docx` }
}
