import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import type { AuthUser } from '../../types/auth.js'
import { UnitStatus } from '@prisma/client'
import type {
  CreateUnitInput,
  UpdateUnitInput,
  ListUnitsQuery,
  BulkUpdateStatusInput,
} from './units.schema.js'

export class NotFoundError extends Error {
  readonly statusCode = 404
  constructor(msg: string) { super(msg); this.name = 'NotFoundError' }
}
export class ConflictError extends Error {
  readonly statusCode = 409
  constructor(msg: string) { super(msg); this.name = 'ConflictError' }
}

// ─── Immutable status transitions ────────────────────────────────────────────
// A sold/contracted unit cannot be made available via a simple status update.
// Those transitions must go through deal/reservation cancellation flows.

const BLOCKED_DIRECT_TRANSITIONS = new Map<UnitStatus, UnitStatus[]>([
  [UnitStatus.SOLD, [UnitStatus.AVAILABLE, UnitStatus.ON_HOLD]],
  [UnitStatus.CONTRACTED, [UnitStatus.AVAILABLE, UnitStatus.ON_HOLD]],
])

function assertStatusTransition(from: UnitStatus, to: UnitStatus) {
  const blocked = BLOCKED_DIRECT_TRANSITIONS.get(from)
  if (blocked?.includes(to)) {
    throw new ConflictError(
      `Cannot change unit status from ${from} to ${to} directly. Cancel the deal/reservation first.`,
    )
  }
}

/** A unit held by a reservation or open deal cannot be put back on the market by hand. */
async function assertNoLiveTransaction(unitIds: string[], to: UnitStatus) {
  if (to !== UnitStatus.AVAILABLE && to !== UnitStatus.ON_HOLD) return
  const [reservations, deals] = await Promise.all([
    prisma.reservation.count({ where: { unitId: { in: unitIds }, status: 'ACTIVE' } }),
    prisma.deal.count({ where: { unitId: { in: unitIds }, status: { notIn: ['CANCELLED', 'COMPLETED'] } } }),
  ])
  if (reservations || deals) {
    throw new ConflictError('Cancel the active reservation or deal before changing the unit status.')
  }
}

// ─── Select shape ─────────────────────────────────────────────────────────────

function unitSelect() {
  return {
    id: true,
    organizationId: true,
    projectId: true,
    buildingId: true,
    floorId: true,
    unitNumber: true,
    unitType: true,
    propertyType: true,
    status: true,
    area: true,
    builtUpArea: true,
    bedrooms: true,
    bathrooms: true,
    parking: true,
    view: true,
    orientation: true,
    finishing: true,
    price: true,
    pricePerMeter: true,
    serviceCharge: true,
    imageUrls: true,
    deliveryDate: true,
    notes: true,
    createdAt: true,
    updatedAt: true,
    project: { select: { id: true, name: true } },
    building: { select: { id: true, name: true } },
    floor: { select: { id: true, floorNumber: true, label: true } },
  } satisfies Prisma.UnitSelect
}

// ─── Service ──────────────────────────────────────────────────────────────────

export async function createUnit(actor: AuthUser, data: CreateUnitInput) {
  // Verify project belongs to org
  const project = await prisma.project.findFirst({
    where: { id: data.projectId, organizationId: actor.organizationId },
    select: { id: true },
  })
  if (!project) throw new NotFoundError('Project not found')

  // Verify building if provided
  if (data.buildingId) {
    const building = await prisma.building.findFirst({
      where: { id: data.buildingId, organizationId: actor.organizationId },
      select: { id: true },
    })
    if (!building) throw new NotFoundError('Building not found')
  }

  // Verify floor if provided
  if (data.floorId) {
    const floor = await prisma.floor.findFirst({
      where: {
        id: data.floorId,
        building: { organizationId: actor.organizationId },
      },
      select: { id: true },
    })
    if (!floor) throw new NotFoundError('Floor not found')
  }

  return prisma.unit.create({
    data: {
      organizationId: actor.organizationId,
      projectId: data.projectId,
      buildingId: data.buildingId,
      floorId: data.floorId,
      unitNumber: data.unitNumber,
      unitType: data.unitType,
      propertyType: data.propertyType,
      area: data.area,
      builtUpArea: data.builtUpArea,
      bedrooms: data.bedrooms,
      bathrooms: data.bathrooms,
      parking: data.parking,
      view: data.view,
      orientation: data.orientation,
      finishing: data.finishing,
      price: data.price,
      pricePerMeter: data.pricePerMeter,
      serviceCharge: data.serviceCharge,
      imageUrls: data.imageUrls,
      deliveryDate: data.deliveryDate ? new Date(data.deliveryDate) : undefined,
      notes: data.notes,
    },
    select: unitSelect(),
  })
}

export async function listUnits(actor: AuthUser, query: ListUnitsQuery) {
  const {
    page, limit,
    projectId, buildingId, floorId,
    status, unitType, propertyType, finishing,
    search, minPrice, maxPrice, minArea, maxArea, bedrooms,
  } = query
  const skip = (page - 1) * limit

  const where = {
    organizationId: actor.organizationId,
    ...(projectId && { projectId }),
    ...(buildingId && { buildingId }),
    ...(floorId && { floorId }),
    ...(status && { status }),
    ...(unitType && { unitType }),
    ...(propertyType && { propertyType }),
    ...(finishing && { finishing }),
    ...(bedrooms !== undefined && { bedrooms }),
    ...(minPrice || maxPrice
      ? {
          price: {
            ...(minPrice && { gte: minPrice }),
            ...(maxPrice && { lte: maxPrice }),
          },
        }
      : {}),
    ...(minArea || maxArea
      ? {
          area: {
            ...(minArea && { gte: minArea }),
            ...(maxArea && { lte: maxArea }),
          },
        }
      : {}),
    ...(search && {
      OR: [
        { unitNumber: { contains: search, mode: 'insensitive' as const } },
        { view: { contains: search, mode: 'insensitive' as const } },
        { notes: { contains: search, mode: 'insensitive' as const } },
      ],
    }),
  }

  const [units, total] = await Promise.all([
    prisma.unit.findMany({
      where,
      select: unitSelect(),
      orderBy: [{ building: { name: 'asc' } }, { unitNumber: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.unit.count({ where }),
  ])

  return { data: units, meta: { page, limit, total, pages: Math.ceil(total / limit) } }
}

export async function getUnit(actor: AuthUser, unitId: string) {
  const unit = await prisma.unit.findFirst({
    where: { id: unitId, organizationId: actor.organizationId },
    select: {
      ...unitSelect(),
      reservations: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          status: true,
          reservationDate: true,
          expiresAt: true,
          customer: { select: { id: true, fullName: true, phone: true } },
        },
      },
      deals: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          dealNumber: true,
          status: true,
          netSaleValue: true,
          pipelineStage: true,
          customer: { select: { id: true, fullName: true } },
          agent: {
            select: {
              id: true,
              profile: { select: { firstName: true, lastName: true } },
            },
          },
        },
      },
      viewings: {
        where: { status: { not: 'CANCELLED' } },
        select: {
          id: true,
          scheduledAt: true,
          status: true,
          outcome: true,
        },
        orderBy: { scheduledAt: 'desc' },
        take: 5,
      },
    },
  })
  if (!unit) throw new NotFoundError('Unit not found')
  // Response keeps the single latest record under the original keys.
  const { reservations, deals, ...rest } = unit
  return { ...rest, reservation: reservations[0] ?? null, deal: deals[0] ?? null }
}

export async function updateUnit(actor: AuthUser, unitId: string, data: UpdateUnitInput) {
  const existing = await prisma.unit.findFirst({
    where: { id: unitId, organizationId: actor.organizationId },
    select: { id: true, status: true, price: true },
  })
  if (!existing) throw new NotFoundError('Unit not found')

  if (data.status && data.status !== existing.status) {
    assertStatusTransition(existing.status, data.status)
    await assertNoLiveTransaction([unitId], data.status)
  }

  return prisma.$transaction(async (tx) => {
    const unit = await tx.unit.update({
      where: { id: unitId },
      data: {
        ...data,
        deliveryDate: data.deliveryDate ? new Date(data.deliveryDate) : undefined,
      },
      select: unitSelect(),
    })
    await writeAudit(tx, actor, 'UPDATE', 'Unit', unitId,
      { status: existing.status, price: String(existing.price) },
      { status: unit.status, price: String(unit.price) })
    return unit
  })
}

export async function deleteUnit(actor: AuthUser, unitId: string) {
  const existing = await prisma.unit.findFirst({
    where: { id: unitId, organizationId: actor.organizationId },
    select: {
      id: true,
      status: true,
      _count: { select: { reservations: true, deals: true } },
    },
  })
  if (!existing) throw new NotFoundError('Unit not found')

  if (existing._count.reservations || existing._count.deals) {
    throw new ConflictError('Cannot delete a unit with reservation or deal history.')
  }

  if (([UnitStatus.RESERVED, UnitStatus.SOLD, UnitStatus.CONTRACTED, UnitStatus.ON_HOLD] as string[]).includes(existing.status)) {
    throw new ConflictError('Cannot delete reserved, contracted, or sold unit.')
  }

  await prisma.$transaction(async (tx) => {
    await tx.unit.delete({ where: { id: unitId } })
    await writeAudit(tx, actor, 'DELETE', 'Unit', unitId, { status: existing.status })
  })
  return { success: true }
}

export async function bulkUpdateStatus(actor: AuthUser, data: BulkUpdateStatusInput) {
  // All units must belong to org
  const units = await prisma.unit.findMany({
    where: {
      id: { in: data.unitIds },
      organizationId: actor.organizationId,
    },
    select: { id: true, status: true },
  })

  if (units.length !== data.unitIds.length) {
    throw new NotFoundError('One or more units not found or not accessible.')
  }

  // Validate all transitions
  for (const unit of units) {
    assertStatusTransition(unit.status, data.status)
  }
  await assertNoLiveTransaction(units.filter((u) => u.status !== data.status).map((u) => u.id), data.status)

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.unit.updateMany({
      where: {
        id: { in: data.unitIds },
        organizationId: actor.organizationId,
      },
      data: { status: data.status },
    })
    for (const unit of units) {
      await writeAudit(tx, actor, 'STATUS_CHANGE', 'Unit', unit.id, { status: unit.status }, { status: data.status })
    }
    return result
  })

  return { updated: updated.count }
}

// ─── Availability check ───────────────────────────────────────────────────────

export async function checkAvailability(actor: AuthUser, unitId: string) {
  const unit = await prisma.unit.findFirst({
    where: { id: unitId, organizationId: actor.organizationId },
    select: {
      id: true,
      unitNumber: true,
      status: true,
      price: true,
      reservations: {
        where: { status: 'ACTIVE' },
        select: { id: true, expiresAt: true },
      },
    },
  })
  if (!unit) throw new NotFoundError('Unit not found')

  return {
    unitId: unit.id,
    unitNumber: unit.unitNumber,
    status: unit.status,
    price: unit.price,
    isAvailable: unit.status === UnitStatus.AVAILABLE,
    activeReservation: unit.reservations[0] ?? null,
  }
}
