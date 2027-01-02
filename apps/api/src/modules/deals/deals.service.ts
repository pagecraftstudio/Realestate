import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { nextDealSequence } from '../../lib/deal-number.js'
import type { AuthUser } from '../../types/auth.js'
import { DealStatus, PipelineStage, Prisma, ReservationStatus, UnitStatus, UserRole } from '@prisma/client'
import type {
  CreateDealInput,
  UpdateDealInput,
  UpdateDealStatusInput,
  UpdatePipelineStageInput,
  ListDealsQuery,
} from './deals.schema.js'
import { commissionAmounts, commissionRules } from '../../lib/commission-rules.js'
import { readScope, assertDiscountAllowed } from '../../lib/sales-rules.js'
import { closeLeases } from '../leases/leases.service.js'
import { closeRequests } from '../owner-requests/owner-requests.service.js'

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

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TERMINAL_STATUSES: DealStatus[] = [DealStatus.COMPLETED, DealStatus.CANCELLED]

const DEALABLE: UnitStatus[] = [UnitStatus.AVAILABLE, UnitStatus.ON_HOLD, UnitStatus.RESERVED]

function assertEditable(status: DealStatus) {
  if (TERMINAL_STATUSES.includes(status)) {
    throw new ConflictError(`Deal is ${status} and cannot be modified.`)
  }
}

function agentScope(actor: AuthUser) {
  return actor.role === UserRole.SALES_AGENT ? { agentId: actor.id } : {}
}

// Forward-only; CANCELLED is reachable from any open status.
const STATUS_ORDER: DealStatus[] = [
  DealStatus.DRAFT, DealStatus.RESERVED, DealStatus.CONTRACTED, DealStatus.PARTIALLY_PAID, DealStatus.COMPLETED,
]

/**
 * DEAL-YYYYMM-##### , allocated inside the creating transaction: the per-org
 * advisory lock is held until that transaction commits.
 */
async function nextDealNumber(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const now    = new Date()
  const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${orgId}))`
  return `DEAL-${yyyymm}-${String(await nextDealSequence(tx, orgId)).padStart(5, '0')}`
}

// ─── Select shape ─────────────────────────────────────────────────────────────

function dealSelect() {
  return {
    id:               true,
    organizationId:   true,
    customerId:       true,
    unitId:           true,
    agentId:          true,
    managerId:        true,
    dealNumber:       true,
    salePrice:        true,
    discount:         true,
    netSaleValue:     true,
    status:           true,
    pipelineStage:    true,
    contractDate:     true,
    closingDate:      true,
    expectedCloseDate: true,
    probability:      true,
    notes:            true,
    metadata:         true,
    createdAt:        true,
    updatedAt:        true,
    customer: {
      select: { id: true, fullName: true, phone: true, email: true },
    },
    unit: {
      select: {
        id: true, unitNumber: true, unitType: true, status: true, price: true, area: true,
        project:  { select: { id: true, name: true } },
        building: { select: { id: true, name: true } },
      },
    },
    agent: {
      select: { id: true, profile: { select: { firstName: true, lastName: true } } },
    },
    manager: {
      select: { id: true, profile: { select: { firstName: true, lastName: true } } },
    },
    reservation: { select: { id: true, status: true, reservationAmount: true } },
    paymentPlan:  { select: { id: true, totalAmount: true, installmentCount: true } },
  } satisfies Prisma.DealSelect
}

// ─── Service ──────────────────────────────────────────────────────────────────

/**
 * Create a deal. An active reservation on the unit must be the one converted
 * (same customer). The unit ends up RESERVED.
 */
export async function createDeal(actor: AuthUser, input: CreateDealInput) {
  return prisma.$transaction(async (tx) => {
    // Verify customer
    const customer = await tx.customer.findFirst({
      where: { id: input.customerId, organizationId: actor.organizationId },
    })
    if (!customer) throw new NotFoundError('Customer not found')

    // Row lock: serialises deal and reservation changes on this unit.
    await tx.$queryRaw`SELECT id FROM units WHERE id = ${input.unitId} FOR UPDATE`
    const unit = await tx.unit.findFirst({
      where: { id: input.unitId, organizationId: actor.organizationId },
    })
    if (!unit) throw new NotFoundError('Unit not found')

    const listPrice = Number(unit.price)
    const agreed = input.salePrice - (input.discount ?? 0)
    if (listPrice > 0) assertDiscountAllowed(actor, ((listPrice - agreed) / listPrice) * 100)

    if (!DEALABLE.includes(unit.status)) {
      throw new ConflictError(`Unit is ${unit.status} and cannot take a new deal.`)
    }

    const existingDeal = await tx.deal.findFirst({
      where: {
        unitId: input.unitId,
        organizationId: actor.organizationId,
        status: { notIn: [DealStatus.CANCELLED, DealStatus.COMPLETED] },
      },
    })
    if (existingDeal) {
      throw new ConflictError(`Unit already has an active deal (${existingDeal.id}).`)
    }

    const held = await tx.reservation.findFirst({
      where: { unitId: input.unitId, organizationId: actor.organizationId, status: ReservationStatus.ACTIVE },
      select: { id: true, customerId: true, awaitingApproval: true, agentId: true },
    })
    if (held?.awaitingApproval) throw new ConflictError('The reservation on this unit is still waiting for approval.')
    if (input.reservationId) {
      if (held?.id !== input.reservationId) {
        throw new NotFoundError('Active reservation not found for this unit.')
      }
      if (held.customerId !== input.customerId) {
        throw new ConflictError('Reservation belongs to a different customer.')
      }
      await tx.reservation.update({
        where: { id: input.reservationId },
        data:  { status: ReservationStatus.CONVERTED },
      })
    } else if (held) {
      throw new ConflictError('Unit has an active reservation; convert it instead.')
    }

    // The sale belongs to whoever reserved it, not to whoever turns it into a deal.
    const agentId = held?.agentId ?? actor.id
    if (input.managerId && !(await tx.user.findFirst({ where: { id: input.managerId, organizationId: actor.organizationId }, select: { id: true } }))) {
      throw new NotFoundError('Manager not found')
    }

    if (unit.status !== UnitStatus.RESERVED) {
      await tx.unit.update({
        where: { id: input.unitId },
        data:  { status: UnitStatus.RESERVED },
      })
    }

    const salePrice    = new Prisma.Decimal(input.salePrice)
    const discount     = new Prisma.Decimal(input.discount ?? 0)
    const netSaleValue = salePrice.minus(discount)
    if (netSaleValue.lte(0)) throw new ConflictError('Discount must be below the sale price.')

    const dealNumber = await nextDealNumber(tx, actor.organizationId)

    const deal = await tx.deal.create({
      data: {
        organizationId:    actor.organizationId,
        customerId:        input.customerId,
        unitId:            input.unitId,
        agentId,
        managerId:         input.managerId,
        dealNumber,
        salePrice,
        discount,
        netSaleValue,
        status:            DealStatus.DRAFT,
        pipelineStage:     (input.pipelineStage as PipelineStage) ?? PipelineStage.RESERVATION,
        contractDate:      input.contractDate      ? new Date(input.contractDate)      : undefined,
        expectedCloseDate: input.expectedCloseDate ? new Date(input.expectedCloseDate) : undefined,
        probability:       input.probability ?? 70,
        notes:             input.notes,
      },
      select: dealSelect(),
    })

    await writeAudit(tx, actor, 'CREATE', 'Deal', deal.id, undefined, {
      unitId: input.unitId, netSaleValue: netSaleValue.toFixed(2),
    })

    const rates = actor.commissions ?? commissionRules(null)
    if (rates.agentRate > 0 || rates.managerRate > 0) {
      await tx.commission.create({
        data: {
          organizationId: actor.organizationId, dealId: deal.id, agentId, managerId: input.managerId ?? null,
          ...commissionAmounts(netSaleValue, rates.agentRate, rates.managerRate, !!input.managerId),
        },
      })
    }

    // Back-link reservation → deal if converted
    if (input.reservationId) {
      await tx.reservation.update({
        where: { id: input.reservationId },
        data:  { dealId: deal.id },
      })
    }

    return deal
  })
}

export async function listDeals(actor: AuthUser, query: ListDealsQuery) {
  const scope = readScope(actor, agentScope(actor))
  const { page, limit, ...filters } = query
  const skip = (page - 1) * limit

  const where = {
    organizationId: actor.organizationId,
    ...(filters.customerId    && { customerId: filters.customerId }),
    ...(filters.unitId        && { unitId: filters.unitId }),
    ...(filters.agentId       && { agentId: filters.agentId }),
    ...(filters.managerId     && { managerId: filters.managerId }),
    ...(filters.status        && { status: filters.status as DealStatus }),
    ...(filters.pipelineStage && { pipelineStage: filters.pipelineStage as PipelineStage }),
    ...scope,
  }

  const [items, total] = await Promise.all([
    prisma.deal.findMany({ where, select: dealSelect(), skip, take: limit, orderBy: { createdAt: 'desc' } }),
    prisma.deal.count({ where }),
  ])

  return { items, total, page, limit, pages: Math.ceil(total / limit) }
}

export async function getDeal(actor: AuthUser, id: string) {
  const scope = readScope(actor, agentScope(actor))
  const deal = await prisma.deal.findFirst({
    where: { id, organizationId: actor.organizationId, ...scope },
    select: {
      ...dealSelect(),
      paymentPlan: { include: { installments: { orderBy: { dueDate: 'asc' } } } },
      payments: { orderBy: { paidAt: 'desc' } },
      refunds: { where: { voidedAt: null }, orderBy: { paidAt: 'desc' } },
      commissions: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  })
  if (!deal) throw new NotFoundError('Deal not found')

  const { commissions, paymentPlan, ...rest } = deal
  const { installments = [], ...plan } = paymentPlan ?? {}
  return {
    ...rest,
    paymentPlan: paymentPlan && {
      ...plan,
      downPaymentPct: Number(paymentPlan.totalAmount) > 0
        ? (Number(paymentPlan.downPayment) / Number(paymentPlan.totalAmount)) * 100
        : 0,
      frequency: ({ 1: 'MONTHLY', 3: 'QUARTERLY', 6: 'SEMI_ANNUAL', 12: 'ANNUAL' } as Record<number, string>)[paymentPlan.frequencyMonths] ?? 'CUSTOM',
    },
    installments: installments.map((i, n) => ({ ...i, installmentNumber: n + 1 })),
    commission: commissions[0] ?? null,
  }
}

export async function updateDeal(actor: AuthUser, id: string, input: UpdateDealInput) {
  const scope = agentScope(actor)
  const existing = await prisma.deal.findFirst({
    where: { id, organizationId: actor.organizationId, ...scope },
  })
  if (!existing) throw new NotFoundError('Deal not found')
  assertEditable(existing.status)

  // Agents cannot change price/discount
  if (actor.role === UserRole.SALES_AGENT && (input.salePrice !== undefined || input.discount !== undefined)) {
    throw new ForbiddenError('Agents cannot modify deal pricing.')
  }

  const netSaleValue = new Prisma.Decimal(input.salePrice ?? existing.salePrice)
    .minus(input.discount ?? existing.discount)
  if ((input.salePrice !== undefined || input.discount !== undefined) && netSaleValue.lte(0)) {
    throw new ConflictError('Discount must be below the sale price.')
  }
  if (input.managerId && !(await prisma.user.findFirst({ where: { id: input.managerId, organizationId: actor.organizationId }, select: { id: true } }))) {
    throw new NotFoundError('Manager not found')
  }

  return prisma.$transaction(async (tx) => {
    if (input.salePrice !== undefined || input.discount !== undefined) {
      await writeAudit(tx, actor, 'UPDATE', 'Deal', id,
        { netSaleValue: String(existing.netSaleValue) }, { netSaleValue: netSaleValue.toFixed(2) })
    }
    // A commission nobody has approved yet follows the new price.
    if (input.salePrice !== undefined || input.discount !== undefined) {
      const open = await tx.commission.findMany({ where: { dealId: id, status: 'PENDING' } })
      for (const c of open) {
        await tx.commission.update({
          where: { id: c.id },
          data: commissionAmounts(netSaleValue, Number(c.agentRate), Number(c.managerRate), !!c.managerId),
        })
      }
    }
    return tx.deal.update({
    where: { id },
    data: {
      ...(input.managerId         !== undefined && { managerId: input.managerId }),
      ...(input.salePrice         !== undefined && { salePrice: input.salePrice, netSaleValue }),
      ...(input.discount          !== undefined && { discount: input.discount, netSaleValue }),
      ...(input.pipelineStage     !== undefined && { pipelineStage: input.pipelineStage as PipelineStage }),
      ...(input.contractDate      !== undefined && { contractDate: new Date(input.contractDate) }),
      ...(input.closingDate       !== undefined && { closingDate: new Date(input.closingDate) }),
      ...(input.expectedCloseDate !== undefined && { expectedCloseDate: new Date(input.expectedCloseDate) }),
      ...(input.probability       !== undefined && { probability: input.probability }),
      ...(input.notes             !== undefined && { notes: input.notes }),
    },
    select: dealSelect(),
    })
  })
}

/**
 * Status transition with side-effects:
 * - COMPLETED  → unit status → SOLD
 * - CANCELLED  → unit status → AVAILABLE (if not already SOLD by another path)
 */
export async function updateDealStatus(
  actor: AuthUser,
  id: string,
  input: UpdateDealStatusInput,
) {
  // Only managers/admins control status
  if (actor.role === UserRole.SALES_AGENT) {
    throw new ForbiddenError('Agents cannot change deal status.')
  }

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM deals WHERE id = ${id} FOR UPDATE`
    const existing = await tx.deal.findFirst({
      where: { id, organizationId: actor.organizationId },
    })
    if (!existing) throw new NotFoundError('Deal not found')
    assertEditable(existing.status)

    const newStatus = input.status as DealStatus
    if (newStatus !== DealStatus.CANCELLED && STATUS_ORDER.indexOf(newStatus) <= STATUS_ORDER.indexOf(existing.status)) {
      throw new ConflictError(`Cannot move a deal from ${existing.status} to ${newStatus}.`)
    }

    // Unit side-effects
    const unitStatus: Partial<Record<DealStatus, UnitStatus>> = {
      CONTRACTED:     UnitStatus.CONTRACTED,
      PARTIALLY_PAID: UnitStatus.CONTRACTED,
      COMPLETED:      UnitStatus.SOLD,
      CANCELLED:      UnitStatus.AVAILABLE,
    }
    const nextUnitStatus = unitStatus[newStatus]
    if (nextUnitStatus) {
      await tx.unit.updateMany({
        where: {
          id: existing.unitId,
          // Cancelling never releases a unit that is already sold.
          ...(newStatus === DealStatus.CANCELLED && { status: { not: UnitStatus.SOLD } }),
        },
        data: { status: nextUnitStatus },
      })
    }

    if (newStatus === DealStatus.CANCELLED) {
      await closeLeases(tx, actor.organizationId, id)
      await closeRequests(tx, id, 'CANCELLED')
      await tx.unitTransfer.updateMany({ where: { dealId: id, status: 'PENDING' }, data: { status: 'REJECTED', decidedById: actor.id, decidedAt: new Date() } })
      await tx.commission.updateMany({ where: { dealId: id, status: { not: 'PAID' } }, data: { status: 'CANCELLED' } })
      // Nothing more is owed. Cheques already at the bank are left for staff to bounce.
      await tx.installment.updateMany({ where: { dealId: id, status: { not: 'PAID' } }, data: { status: 'CANCELLED', overdueDays: 0 } })
      await tx.cheque.updateMany({ where: { dealId: id, status: { in: ['RECEIVED', 'BOUNCED'] } }, data: { status: 'CANCELLED' } })
      await tx.rescheduleRequest.updateMany({ where: { dealId: id, status: 'PENDING' }, data: { status: 'REJECTED', decidedById: actor.id, decidedAt: new Date() } })
    }

    await writeAudit(tx, actor, 'STATUS_CHANGE', 'Deal', id, { status: existing.status }, { status: newStatus })

    return tx.deal.update({
      where: { id },
      data: {
        status:        newStatus,
        ...(input.pipelineStage && { pipelineStage: input.pipelineStage as PipelineStage }),
        ...(newStatus === DealStatus.COMPLETED && { closingDate: new Date(), probability: 100 }),
        ...(newStatus === DealStatus.CANCELLED && { probability: 0 }),
        ...(input.reason && { notes: existing.notes ? `${existing.notes}\n${input.reason}` : input.reason }),
      },
      select: dealSelect(),
    })
  })
}

export async function updatePipelineStage(
  actor: AuthUser,
  id: string,
  input: UpdatePipelineStageInput,
) {
  const scope = agentScope(actor)
  const existing = await prisma.deal.findFirst({
    where: { id, organizationId: actor.organizationId, ...scope },
  })
  if (!existing) throw new NotFoundError('Deal not found')
  assertEditable(existing.status)

  return prisma.deal.update({
    where: { id },
    data: {
      pipelineStage: input.pipelineStage as PipelineStage,
      ...(input.probability !== undefined && { probability: input.probability }),
    },
    select: dealSelect(),
  })
}
