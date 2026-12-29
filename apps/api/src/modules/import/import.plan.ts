import { randomUUID } from 'node:crypto'
import type { Prisma, UnitStatus, UnitType } from '@prisma/client'
import type { Row, SheetKey, Workbook } from './import.sheet.js'

export type Issue = { sheet: SheetKey; row: number; code: string; value?: string }

export type Existing = {
  projects: { id: string; name: string }[]
  buildings: { id: string; projectId: string; name: string }[]
  floors: { id: string; buildingId: string; floorNumber: number }[]
  units: { projectId: string; buildingId: string | null; unitNumber: string }[]
  clients: { phone: string | null; email: string | null }[]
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

/** Decides what an upload would create. Pure: reads no database and writes nothing. */
export function planImport(book: Workbook, existing: Existing, organizationId: string) {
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
  const unitKeys = new Set(existing.units.map((u) => unitKey(u.projectId, u.buildingId, u.unitNumber)))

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
    unitKeys.add(key)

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
    units.push({
      id: newId(), organizationId, projectId, buildingId, floorId, unitNumber: v['unitNumber']!,
      unitType: unitType!, status: status!, price, area, bedrooms, bathrooms,
    })
  }
  for (const b of buildings) {
    b.floorsCount = Math.max(1, ...floors.filter((f) => f.buildingId === b.id).map((f) => f.floorNumber))
  }

  const phones = new Set(existing.clients.map((c) => phoneKey(c.phone ?? '')).filter(Boolean))
  const emails = new Set(existing.clients.map((c) => norm(c.email ?? '')).filter(Boolean))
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
    if (key) phones.add(key)
    if (email) emails.add(email)
    clients.push({ id: newId(), organizationId, fullName: v['name'], phone: phone || null, email: email || null, city: v['city'] || null, notes: v['notes'] || null })
  }

  const totalValue = units.reduce((sum, u) => sum + BigInt(u.price.replace('.', '')), 0n)
  return {
    errors,
    skipped,
    create: { projects, buildings, floors, units, clients },
    summary: {
      projects: projects.length,
      buildings: buildings.length,
      units: units.length,
      clients: clients.length,
      totalValue: `${totalValue / 100n}.${String(totalValue % 100n).padStart(2, '0')}`,
    },
  }
}
