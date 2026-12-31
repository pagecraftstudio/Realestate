import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import type { AuthUser } from '../../types/auth.js'
import { Prisma, ReservationStatus, UnitStatus, UserRole } from '@prisma/client'
import type {
  CreateReservationInput,
  UpdateReservationInput,
  CancelReservationInput,
  ListReservationsQuery,
} from './reservations.schema.js'
import { readScope, assertHoldAllowed, holdExpiry } from '../../lib/sales-rules.js'

// ─── Errors ───────────────────────────────────────────────────────────────────

export class NotFoundError extends Error {
  readonly statusCode = 404
  constructor(msg: string) { super(msg); this.name = 'NotFoundError' }
}

export class ForbiddenError extends Error {
  readonly statusCode = 403
  constructor(msg: string) { super(msg); this.name = 'ForbiddenError' }
}

export class ConflictError extends Error {
  readonly statusCode = 409
  constructor(msg: string) { super(msg); this.name = 'ConflictError' }
}

// ─── Select shape ─────────────────────────────────────────────────────────────

function reservationSelect() {
  return {
    id:                true,
    organizationId:    true,
    unitId:            true,
    customerId:        true,
    agentId:           true,
    dealId:            true,
    reservationDate:   true,
    expiresAt:         true,
    reservationAmount: true,
    status:            true,
    awaitingApproval:  true,
    paymentStatus:     true,
    documentUrl:       true,
    notes:             true,
    createdAt:         true,
    updatedAt:         true,
    unit: {
      select: {
        id: true, unitNumber: true, unitType: true, status: true, price: true, area: true,
        project:  { select: { id: true, name: true } },
        building: { select: { id: true, name: true } },
      },
    },
    customer: {
      select: { id: true, fullName: true, phone: true, email: true },
    },
    agent: {
      select: {
        id: true,
        profile: { select: { firstName: true, lastName: true } },
      },
    },
  } satisfies Prisma.ReservationSelect
}

const RESERVABLE: UnitStatus[] = [UnitStatus.AVAILABLE, UnitStatus.ON_HOLD]

/** Move an ACTIVE reservation to a final state and release its unit, atomically. */
async function closeReservation(
  tx: Prisma.TransactionClient,
  existing: { id: string; unitId: string; status: ReservationStatus },
  data: { status: ReservationStatus; notes?: string | null },
) {
  const closed = await tx.reservation.updateMany({
    where: { id: existing.id, status: ReservationStatus.ACTIVE },
    data,
  })
  if (closed.count === 0) throw new ConflictError(`Reservation is already ${existing.status}.`)

  await tx.unit.updateMany({
    where: { id: existing.unitId, status: UnitStatus.RESERVED },
    data:  { status: UnitStatus.AVAILABLE },
  })

  return tx.reservation.findUniqueOrThrow({ where: { id: existing.id }, select: reservationSelect() })
}

/** Cron: expire overdue reservations and release their units. Safe to run repeatedly or concurrently. */
export async function expireReservations(now = new Date()) {
  const due = await prisma.reservation.findMany({
    where:  { status: ReservationStatus.ACTIVE, expiresAt: { lt: now } },
    select: { id: true, unitId: true, status: true },
  })
  let expired = 0
  for (const reservation of due) {
    try {
      await prisma.$transaction((tx) => closeReservation(tx, reservation, { status: ReservationStatus.EXPIRED }))
      expired++
    } catch (err) {
      if (!(err instanceof ConflictError)) throw err // converted or cancelled meanwhile
    }
  }
  return expired
}

// ─── Service ──────────────────────────────────────────────────────────────────

/**
 * Reserve a unit. Only AVAILABLE or ON_HOLD units are reservable; a partial
 * unique index also guarantees one ACTIVE reservation per unit.
 */
export async function createReservation(
  actor: AuthUser,
  input: CreateReservationInput,
) {
  const expiresAt = input.expiresAt ? new Date(input.expiresAt) : holdExpiry(actor.holds)
  assertHoldAllowed(actor, { expiresAt, amount: input.reservationAmount })
  const awaitingApproval = actor.role === UserRole.SALES_AGENT && !!actor.holds?.agentNeedsApproval

  return prisma.$transaction(async (tx) => {
    const unit = await tx.unit.findFirst({
      where: { id: input.unitId, organizationId: actor.organizationId },
      select: { id: true },
    })
    if (!unit) throw new NotFoundError('Unit not found')

    // Verify customer belongs to org
    const customer = await tx.customer.findFirst({
      where: { id: input.customerId, organizationId: actor.organizationId },
    })
    if (!customer) throw new NotFoundError('Customer not found')

    // Conditional update is the lock: of two concurrent requests only one matches.
    const claimed = await tx.unit.updateMany({
      where: { id: input.unitId, organizationId: actor.organizationId, status: { in: RESERVABLE } },
      data:  { status: UnitStatus.RESERVED },
    })
    if (claimed.count === 0) throw new ConflictError('Unit is not available for reservation.')

    // Create reservation
    const reservation = await tx.reservation.create({
      data: {
        organizationId:    actor.organizationId,
        unitId:            input.unitId,
        customerId:        input.customerId,
        agentId:           actor.id,
        expiresAt,
        awaitingApproval,
        reservationAmount: input.reservationAmount,
        paymentStatus:     input.paymentStatus,
        documentUrl:       input.documentUrl,
        notes:             input.notes,
        status:            ReservationStatus.ACTIVE,
      },
      select: reservationSelect(),
    })
    await writeAudit(tx, actor, 'CREATE', 'Reservation', reservation.id, undefined, {
      unitId: input.unitId, customerId: input.customerId,
    })

    return reservation
  })
}

export async function listReservations(
  actor: AuthUser,
  query: ListReservationsQuery,
) {
  const scope = readScope(actor, actor.role === UserRole.SALES_AGENT ? { agentId: actor.id } : {})
  const { page, limit, ...filters } = query
  const skip = (page - 1) * limit

  const where = {
    organizationId: actor.organizationId,
    ...(filters.customerId && { customerId: filters.customerId }),
    ...(filters.unitId     && { unitId: filters.unitId }),
    ...(filters.agentId    && { agentId: filters.agentId }),
    ...(filters.status     && { status: filters.status as ReservationStatus }),
    ...scope,
  }

  const [items, total] = await Promise.all([
    prisma.reservation.findMany({
      where, select: reservationSelect(), skip, take: limit, orderBy: { createdAt: 'desc' },
    }),
    prisma.reservation.count({ where }),
  ])

  return { items, total, page, limit, pages: Math.ceil(total / limit) }
}

export async function getReservation(actor: AuthUser, id: string) {
  const scope = readScope(actor, actor.role === UserRole.SALES_AGENT ? { agentId: actor.id } : {})
  const reservation = await prisma.reservation.findFirst({
    where: { id, organizationId: actor.organizationId, ...scope },
    select: {
      ...reservationSelect(),
      // Everything the printed reservation form needs.
      customer: { select: { id: true, fullName: true, phone: true, email: true, nationality: true, idNumber: true, address: true, city: true } },
      unit: {
        select: {
          ...reservationSelect().unit.select,
          builtUpArea: true,
          floor: { select: { floorNumber: true, label: true } },
        },
      },
      organization: { select: { name: true, address: true, phone: true, currency: true, settings: true } },
    },
  })
  if (!reservation) throw new NotFoundError('Reservation not found')
  const { organization: { settings, ...company }, ...rest } = reservation
  const terms = (settings as { reservations?: { formTerms?: string } } | null)?.reservations?.formTerms ?? ''
  return { ...rest, company, terms }
}

export async function updateReservation(
  actor: AuthUser,
  id: string,
  input: UpdateReservationInput,
) {
  const scope = actor.role === UserRole.SALES_AGENT ? { agentId: actor.id } : {}
  const existing = await prisma.reservation.findFirst({
    where: { id, organizationId: actor.organizationId, ...scope },
  })
  if (!existing) throw new NotFoundError('Reservation not found')

  if (existing.status !== ReservationStatus.ACTIVE) {
    throw new ConflictError(`Reservation is ${existing.status} and cannot be modified.`)
  }

  assertHoldAllowed(actor, {
    expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined,
    amount: input.reservationAmount ?? Number(existing.reservationAmount ?? 0),
  })

  return prisma.reservation.update({
    where: { id },
    data: {
      ...(input.expiresAt         !== undefined && { expiresAt: new Date(input.expiresAt) }),
      ...(input.reservationAmount !== undefined && { reservationAmount: input.reservationAmount }),
      ...(input.paymentStatus     !== undefined && { paymentStatus: input.paymentStatus }),
      ...(input.documentUrl       !== undefined && { documentUrl: input.documentUrl }),
      ...(input.notes             !== undefined && { notes: input.notes }),
    },
    select: reservationSelect(),
  })
}

export async function approveReservation(actor: AuthUser, id: string) {
  if (actor.role === UserRole.SALES_AGENT) throw new ForbiddenError('Agents cannot approve reservations.')

  return prisma.$transaction(async (tx) => {
    const { count } = await tx.reservation.updateMany({
      where: { id, organizationId: actor.organizationId, status: ReservationStatus.ACTIVE, awaitingApproval: true },
      data: { awaitingApproval: false },
    })
    if (!count) throw new ConflictError('There is nothing to approve on this reservation.')
    await writeAudit(tx, actor, 'UPDATE', 'Reservation', id, { awaitingApproval: true }, { awaitingApproval: false })
    return tx.reservation.findUniqueOrThrow({ where: { id }, select: reservationSelect() })
  })
}

/**
 * Cancel reservation.
 * Transaction: set reservation CANCELLED + revert unit → AVAILABLE.
 * Only allowed if reservation is ACTIVE (not yet CONVERTED to deal).
 */
export async function cancelReservation(
  actor: AuthUser,
  id: string,
  input: CancelReservationInput,
) {
  // Only managers/admins can cancel; agents cannot
  if (actor.role === UserRole.SALES_AGENT) {
    throw new ForbiddenError('Agents cannot cancel reservations. Contact a manager.')
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.reservation.findFirst({
      where: { id, organizationId: actor.organizationId },
    })
    if (!existing) throw new NotFoundError('Reservation not found')

    if (existing.status !== ReservationStatus.ACTIVE) {
      throw new ConflictError(`Reservation is already ${existing.status}.`)
    }

    await writeAudit(tx, actor, 'STATUS_CHANGE', 'Reservation', id, { status: existing.status }, { status: 'CANCELLED' })
    return closeReservation(tx, existing, {
      status: ReservationStatus.CANCELLED,
      notes: input.reason
        ? `${existing.notes ? existing.notes + '\n' : ''}CANCELLED: ${input.reason}`
        : existing.notes,
    })
  })
}

/**
 * Expire reservation (called by BullMQ job or manual trigger).
 * Reverts unit to AVAILABLE if still RESERVED.
 */
export async function expireReservation(actor: AuthUser, id: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.reservation.findFirst({
      where: { id, organizationId: actor.organizationId },
    })
    if (!existing) throw new NotFoundError('Reservation not found')

    if (existing.status !== ReservationStatus.ACTIVE) {
      throw new ConflictError(`Reservation is already ${existing.status}.`)
    }

    await writeAudit(tx, actor, 'STATUS_CHANGE', 'Reservation', id, { status: existing.status }, { status: 'EXPIRED' })
    return closeReservation(tx, existing, { status: ReservationStatus.EXPIRED })
  })
}
