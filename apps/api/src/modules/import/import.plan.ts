import { randomUUID } from 'node:crypto'
import type { DealStatus, InstallmentStatus, Prisma, UnitStatus, UnitType } from '@prisma/client'
import type { Row, SheetKey, Workbook } from './import.sheet.js'

export type Issue = { sheet: SheetKey; row: number; code: string; value?: string }

export type Existing = {
  projects: { id: string; name: string }[]
  buildings: { id: string; projectId: string; name: string }[]
  floors: { id: string; buildingId: string; floorNumber: number }[]
  units: { id: string; projectId: string; buildingId: string | null; unitNumber: string; price: { toString(): string }; status: UnitStatus }[]
  clients: { id: string; phone: string | null; email: string | null }[]
  /** Units that already have a deal which is not cancelled. */
  soldUnitIds: string[]
  /** Units held by an active reservation. */
  reservedUnitIds: string[]
}

// The request schemas accept only cuid-shaped ids (`c` + no hyphens), so a plain UUID is rejected.
const newId = () => `c${randomUUID().replace(/-/g, '')}`

const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()

/** Same person whether written 010…, +20 10… or 0020 10… */
export function phoneKey(phone: string): string {
  let d = phone.replace(/\D/g, '').replace(/^00/, '')
  if (d.length === 12 && d.startsWith('20')) d = d.slice(2)
  return d.replace(/^0+/, '')
}

const TYPES: Record<string, UnitType> = {
  apartment: 'APARTMENT', شقة: 'APARTMENT', villa: 'VILLA', فيلا: 'VILLA', townhouse: 'TOWNHOUSE', 'تاون هاوس': 'TOWNHOUSE',
  duplex: 'DUPLEX', دوبلكس: 'DUPLEX', penthouse: 'PENTHOUSE', بنتهاوس: 'PENTHOUSE', studio: 'STUDIO', استوديو: 'STUDIO',
  office: 'OFFICE', مكتب: 'OFFICE', shop: 'SHOP', محل: 'SHOP', warehouse: 'WAREHOUSE', مخزن: 'WAREHOUSE',
  land: 'LAND_PLOT', أرض: 'LAND_PLOT', other: 'OTHER', أخرى: 'OTHER',
}
// Reserved and contracted units need a reservation or deal behind them, so they are not importable.
const STATUSES: Record<string, UnitStatus> = {
  available: 'AVAILABLE', متاح: 'AVAILABLE', sold: 'SOLD', مباع: 'SOLD', unavailable: 'UNAVAILABLE', 'غير متاح': 'UNAVAILABLE',
}

/** "1,500,000.50" -> "1500000.50"; null when it is not a positive amount that fits the column. */
function amount(raw: string, maxWholeDigits: number): string | null {
  const s = raw.replace(/[,٬\s]/g, '').replace('٫', '.')
  const m = /^(\d+)(\.\d+)?$/.exec(s)
  if (!m || m[1]!.length > maxWholeDigits || Number(s) <= 0) return null
  return Number(s).toFixed(2)
}

function whole(raw: string, min: number, max: number): number | null {
  const n = Number(raw)
  return /^-?\d+$/.test(raw) && n >= min && n <= max ? n : null
}

/** Whole piastres, so money is added and compared exactly. */
const cents = (s: string) => BigInt(Number(s).toFixed(2).replace('.', ''))
const money = (n: bigint) => `${n / 100n}.${String(n % 100n).padStart(2, '0')}`

/** 2026-03-31 or 31/03/2026; null for anything that is not a real day. */
function day(raw: string): Date | null {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw)
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(raw)
  if (!iso && !dmy) return null
  const [y, m, d] = (iso ? [iso[1], iso[2], iso[3]] : [dmy![3], dmy![2], dmy![1]]).map(Number) as [number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d))
  return y >= 1990 && y <= 2100 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null
}

/** Decides what an upload would create. Pure: reads no database and writes nothing. */
export function planImport(book: Workbook, existing: Existing, organizationId: string, now = new Date()) {
  const errors: Issue[] = []
  const skipped: Issue[] = []
  const projects: Prisma.ProjectCreateManyInput[] = []
  const buildings: Prisma.BuildingCreateManyInput[] = []
  const floors: Prisma.FloorCreateManyInput[] = []
  const units: (Prisma.UnitCreateManyInput & { price: string })[] = []
  const clients: Prisma.CustomerCreateManyInput[] = []

  const issue = (list: Issue[], sheet: SheetKey, r: Row, code: string, value?: string) =>
    list.push({ sheet, row: r.row, code, value })

  const projectIds = new Map(existing.projects.map((p) => [norm(p.name), p.id]))
  for (const r of book.projects) {
    const v = r.values
    if (!v['name']) { issue(errors, 'projects', r, 'nameRequired'); continue }
    if (projectIds.has(norm(v['name']))) { issue(skipped, 'projects', r, 'exists', v['name']); continue }
    const id = newId()
    projectIds.set(norm(v['name']), id)
    projects.push({ id, organizationId, name: v['name'], developer: v['developer'] || null, city: v['city'] || null, district: v['district'] || null })
  }

  const buildingIds = new Map(existing.buildings.map((b) => [`${b.projectId}|${norm(b.name)}`, b.id]))
  const floorIds = new Map(existing.floors.map((f) => [`${f.buildingId}|${f.floorNumber}`, f.id]))
  const unitKey = (projectId: string, buildingId: string | null | undefined, n: string) => `${projectId}|${buildingId ?? ''}|${norm(n)}`
  type UnitRef = { id: string; price: string; status: UnitStatus; row?: (typeof units)[number] }
  const unitKeys = new Map<string, UnitRef>(
    existing.units.map((u) => [unitKey(u.projectId, u.buildingId, u.unitNumber), { id: u.id, price: u.price.toString(), status: u.status }]),
  )

  for (const r of book.units) {
    const v = r.values
    const before = errors.length
    const projectId = v['project'] ? projectIds.get(norm(v['project'])) : undefined
    if (!v['project']) issue(errors, 'units', r, 'projectRequired')
    else if (!projectId) issue(errors, 'units', r, 'unknownProject', v['project'])
    if (!v['unitNumber']) issue(errors, 'units', r, 'unitNumberRequired')
    const price = amount(v['price'] ?? '', 13)
    if (!price) issue(errors, 'units', r, 'badPrice', v['price'])
    const area = v['area'] ? amount(v['area'], 8) : null
    if (v['area'] && !area) issue(errors, 'units', r, 'badNumber', v['area'])
    const count = (field: 'bedrooms' | 'bathrooms') => {
      if (!v[field]) return null
      const n = whole(v[field]!, 0, 100)
      if (n === null) issue(errors, 'units', r, 'badNumber', v[field])
      return n
    }
    const bedrooms = count('bedrooms')
    const bathrooms = count('bathrooms')
    const floor = v['floor'] ? whole(v['floor'], -10, 200) : null
    if (v['floor'] && floor === null) issue(errors, 'units', r, 'badNumber', v['floor'])
    if (floor !== null && !v['building']) issue(errors, 'units', r, 'floorNeedsBuilding')
    const unitType = v['type'] ? TYPES[norm(v['type'])] : 'APARTMENT'
    if (!unitType) issue(errors, 'units', r, 'unknownType', v['type'])
    const status = v['status'] ? STATUSES[norm(v['status'])] : 'AVAILABLE'
    if (!status) issue(errors, 'units', r, 'unknownStatus', v['status'])
    if (errors.length > before || !projectId || !price) continue

    let buildingId: string | null = null
    if (v['building']) {
      const key = `${projectId}|${norm(v['building'])}`
      buildingId = buildingIds.get(key) ?? null
      if (!buildingId) {
        buildingId = newId()
        buildingIds.set(key, buildingId)
        buildings.push({ id: buildingId, organizationId, projectId, name: v['building'] })
      }
    }
    const key = unitKey(projectId, buildingId, v['unitNumber']!)
    if (unitKeys.has(key)) { issue(skipped, 'units', r, 'exists', v['unitNumber']); continue }
    const ref: UnitRef = { id: newId(), price, status: status! }
    unitKeys.set(key, ref)

    let floorId: string | null = null
    if (buildingId && floor !== null) {
      const fKey = `${buildingId}|${floor}`
      floorId = floorIds.get(fKey) ?? null
      if (!floorId) {
        floorId = newId()
        floorIds.set(fKey, floorId)
        floors.push({ id: floorId, buildingId, floorNumber: floor })
      }
    }
    units.push((ref.row = {
      id: ref.id, organizationId, projectId, buildingId, floorId, unitNumber: v['unitNumber']!,
      unitType: unitType!, status: status!, price, area, bedrooms, bathrooms,
    }))
  }
  for (const b of buildings) {
    b.floorsCount = Math.max(1, ...floors.filter((f) => f.buildingId === b.id).map((f) => f.floorNumber))
  }

  // phone or email -> client id
  const phones = new Map(existing.clients.map((c) => [phoneKey(c.phone ?? ''), c.id]))
  const emails = new Map(existing.clients.map((c) => [norm(c.email ?? ''), c.id]))
  phones.delete('')
  emails.delete('')
  for (const r of book.clients) {
    const v = r.values
    let phone = v['phone'] ?? ''
    // Excel drops the leading zero of an Egyptian mobile typed as a number.
    if (/^1\d{9}$/.test(phone)) phone = `0${phone}`
    const email = norm(v['email'] ?? '')
    const key = phoneKey(phone)
    if (!v['name']) { issue(errors, 'clients', r, 'nameRequired'); continue }
    if (!phone && !email) { issue(errors, 'clients', r, 'contactRequired'); continue }
    if (phone && key.length < 7) { issue(errors, 'clients', r, 'badPhone', phone); continue }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { issue(errors, 'clients', r, 'badEmail', email); continue }
    if ((key && phones.has(key)) || (email && emails.has(email))) { issue(skipped, 'clients', r, 'exists', v['name']); continue }
    const id = newId()
    if (key) phones.set(key, id)
    if (email) emails.set(email, id)
    clients.push({ id, organizationId, fullName: v['name'], phone: phone || null, email: email || null, city: v['city'] || null, notes: v['notes'] || null })
  }

  // ── Deals and their schedules ──
  /** The unit a deal or installment row points at. */
  const findUnit = (sheet: SheetKey, r: Row): UnitRef | null => {
    const v = r.values
    if (!v['project'] || !v['unitNumber']) {
      issue(errors, sheet, r, v['project'] ? 'unitNumberRequired' : 'projectRequired')
      return null
    }
    const projectId = projectIds.get(norm(v['project']))
    const buildingId = v['building'] ? buildingIds.get(`${projectId}|${norm(v['building'])}`) : null
    const unit = projectId && buildingId !== undefined ? unitKeys.get(unitKey(projectId, buildingId, v['unitNumber'])) : undefined
    if (!unit) issue(errors, sheet, r, 'unknownUnit', v['unitNumber'])
    return unit ?? null
  }

  type Line = { row: Row; dueDate: Date; amount: bigint; paid: bigint; paidAt: Date | null }
  type Sale = { row: Row; unit: UnitRef; customerId: string; salePrice: bigint; discount: bigint; contractDate: Date | null; lines: Line[]; bad: boolean }
  const sales = new Map<string, Sale>() // by unit id
  const sold = new Set(existing.soldUnitIds)
  const reserved = new Set(existing.reservedUnitIds)
  const skippedUnits = new Set<string>()
  // A deal row with a problem must not also report every one of its installments.
  const failedUnits = new Set<string>()

  for (const r of book.deals) {
    const v = r.values
    const unit = findUnit('deals', r)
    if (!unit) continue
    if (sold.has(unit.id)) { skippedUnits.add(unit.id); issue(skipped, 'deals', r, 'exists', v['unitNumber']); continue }
    const before = errors.length
    if (sales.has(unit.id)) issue(errors, 'deals', r, 'duplicateDeal', v['unitNumber'])
    if (reserved.has(unit.id)) issue(errors, 'deals', r, 'unitReserved', v['unitNumber'])
    if (unit.status === 'UNAVAILABLE') issue(errors, 'deals', r, 'unitUnavailable', v['unitNumber'])
    const contact = v['client'] ?? ''
    const customerId = contact.includes('@') ? emails.get(norm(contact)) : phones.get(phoneKey(contact))
    if (!contact) issue(errors, 'deals', r, 'clientRequired')
    else if (!customerId) issue(errors, 'deals', r, 'unknownClient', contact)
    const salePrice = amount(v['salePrice'] || unit.price, 13)
    if (!salePrice) issue(errors, 'deals', r, 'badPrice', v['salePrice'])
    const discount = v['discount'] && Number(v['discount']) !== 0 ? amount(v['discount'], 13) : '0'
    if (!discount || (salePrice && cents(discount) >= cents(salePrice))) issue(errors, 'deals', r, 'badDiscount', v['discount'])
    const contractDate = v['contractDate'] ? day(v['contractDate']) : null
    if (v['contractDate'] && !contractDate) issue(errors, 'deals', r, 'badDate', v['contractDate'])
    if (errors.length > before || !customerId || !salePrice || !discount) { failedUnits.add(unit.id); continue }
    sales.set(unit.id, { row: r, unit, customerId, salePrice: cents(salePrice), discount: cents(discount), contractDate, lines: [], bad: false })
  }

  for (const r of book.installments) {
    const v = r.values
    const unit = findUnit('installments', r)
    if (!unit || skippedUnits.has(unit.id) || failedUnits.has(unit.id)) continue
    const sale = sales.get(unit.id)
    if (!sale) { issue(errors, 'installments', r, 'noDeal', v['unitNumber']); continue }
    const before = errors.length
    const dueDate = day(v['dueDate'] ?? '')
    if (!dueDate) issue(errors, 'installments', r, 'badDate', v['dueDate'])
    const due = amount(v['amount'] ?? '', 13)
    if (!due) issue(errors, 'installments', r, 'badAmount', v['amount'])
    const paid = v['paid'] && Number(v['paid']) !== 0 ? amount(v['paid'], 13) : '0'
    if (!paid || (due && cents(paid) > cents(due))) issue(errors, 'installments', r, 'badPaid', v['paid'])
    const paidAt = v['paidDate'] ? day(v['paidDate']) : null
    if (v['paidDate'] && !paidAt) issue(errors, 'installments', r, 'badDate', v['paidDate'])
    else if (paid && paid !== '0' && !paidAt) issue(errors, 'installments', r, 'paidDateRequired')
    if (errors.length > before) { sale.bad = true; continue }
    sale.lines.push({ row: r, dueDate: dueDate!, amount: cents(due!), paid: cents(paid!), paidAt })
  }

  const deals: (Omit<Prisma.DealCreateManyInput, 'agentId' | 'dealNumber' | 'organizationId'> & { id: string })[] = []
  const plans: Prisma.PaymentPlanCreateManyInput[] = []
  const installments: Prisma.InstallmentCreateManyInput[] = []
  const payments: Omit<Prisma.PaymentCreateManyInput, 'currency'>[] = []
  /** Units that were already saved and whose status a deal changes. */
  const unitChanges: { id: string; from: UnitStatus; to: UnitStatus }[] = []
  let dealsValue = 0n
  let paidValue = 0n
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())

  for (const sale of sales.values()) {
    if (sale.bad) continue
    const net = sale.salePrice - sale.discount
    const scheduled = sale.lines.reduce((sum, l) => sum + l.amount, 0n)
    if (!sale.lines.length) { issue(errors, 'deals', sale.row, 'noSchedule', sale.row.values['unitNumber']); continue }
    if (scheduled !== net) { issue(errors, 'deals', sale.row, 'scheduleTotal', `${money(scheduled)} ≠ ${money(net)}`); continue }

    const paid = sale.lines.reduce((sum, l) => sum + l.paid, 0n)
    const status: DealStatus = paid === net ? 'COMPLETED' : paid > 0n ? 'PARTIALLY_PAID' : 'CONTRACTED'
    const lines = [...sale.lines].sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
    const id = newId()
    const planId = newId()
    deals.push({
      id, customerId: sale.customerId, unitId: sale.unit.id,
      salePrice: money(sale.salePrice), discount: money(sale.discount), netSaleValue: money(net),
      status, contractDate: sale.contractDate,
      pipelineStage: status === 'COMPLETED' ? 'CLOSED_WON' : 'CONTRACT',
      probability: status === 'COMPLETED' ? 100 : 90,
      closingDate: status === 'COMPLETED' ? new Date(Math.max(...lines.map((l) => l.paidAt!.getTime()))) : null,
    })
    // The sheet lists every amount, the down payment included, as its own dated row.
    plans.push({
      id: planId, dealId: id, organizationId, totalAmount: money(net), downPayment: '0', remainingAmount: money(net),
      installmentCount: lines.length, installmentAmount: money(lines[0]!.amount), frequencyMonths: 0, startDate: lines[0]!.dueDate,
    })
    for (const l of lines) {
      const settled = l.paid === l.amount
      const late = Math.max(0, Math.floor((today - l.dueDate.getTime()) / 86_400_000))
      const lineStatus: InstallmentStatus = settled ? 'PAID' : l.paid > 0n ? 'PARTIALLY_PAID' : late > 0 ? 'OVERDUE' : 'UPCOMING'
      const installmentId = newId()
      installments.push({
        id: installmentId, paymentPlanId: planId, dealId: id, organizationId, dueDate: l.dueDate,
        amount: money(l.amount), paidAmount: money(l.paid), remainingAmount: money(l.amount - l.paid),
        status: lineStatus, paidAt: settled ? l.paidAt : null, overdueDays: settled ? 0 : late,
      })
      if (l.paid > 0n) {
        payments.push({ id: newId(), organizationId, dealId: id, installmentId, customerId: sale.customerId, amount: money(l.paid), method: 'OTHER', paidAt: l.paidAt! })
      }
    }
    const to: UnitStatus = status === 'COMPLETED' ? 'SOLD' : 'CONTRACTED'
    if (sale.unit.row) sale.unit.row.status = to
    else if (sale.unit.status !== to) unitChanges.push({ id: sale.unit.id, from: sale.unit.status, to })
    dealsValue += net
    paidValue += paid
  }

  const totalValue = units.reduce((sum, u) => sum + cents(u.price), 0n)
  return {
    errors,
    skipped,
    create: { projects, buildings, floors, units, clients, deals, plans, installments, payments },
    unitChanges,
    summary: {
      projects: projects.length,
      buildings: buildings.length,
      units: units.length,
      clients: clients.length,
      totalValue: money(totalValue),
      deals: deals.length,
      installments: installments.length,
      dealsValue: money(dealsValue),
      paidValue: money(paidValue),
    },
  }
}
