import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  createPaymentPlan,
  getPaymentPlan,
  updatePaymentPlan,
  listInstallments,
  getInstallment,
  updateInstallment,
  recordPayment,
  listPayments,
  getPayment,
  voidPayment,
  NotFoundError,
  ConflictError,
  ForbiddenError,
  ValidationError,
} from '../payment-plans.service.js'
import { DealStatus, InstallmentStatus, Prisma, UserRole } from '@prisma/client'

// ─── Prisma mock ──────────────────────────────────────────────────────────────

const { mockTx, mockPrisma } = vi.hoisted(() => {
  const fns = (...names: string[]): any => Object.fromEntries(names.map((n) => [n, vi.fn()]))
  const paymentPlan = fns('findFirst', 'findUnique', 'create', 'update')
  const installment = fns('findMany', 'findFirst', 'findUnique', 'findUniqueOrThrow', 'update', 'count', 'createMany')
  const payment = fns('findMany', 'findFirst', 'findUniqueOrThrow', 'create', 'update', 'count', 'aggregate')
  const deal = fns('findFirst', 'update')
  const shared = { paymentPlan, installment, payment, deal }
  const mockTx: any = {
    cheque: { updateMany: vi.fn() },
    ...shared,
    unit: fns('update'),
    organization: fns('findUniqueOrThrow'),
    auditLog: fns('create'),
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn(),
  }
  return { mockTx, mockPrisma: { ...shared, $transaction: vi.fn((fn: any) => fn(mockTx)) } }
})

vi.mock('../../../lib/prisma.js', () => ({ prisma: mockPrisma }))

import { prisma } from '../../../lib/prisma.js'

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const ORG_ID   = 'org_1'
const DEAL_ID  = 'deal_1'
const PLAN_ID  = 'plan_1'
const INST_ID  = 'inst_1'
const PAY_ID   = 'pay_1'
const CUST_ID  = 'cust_1'

const adminActor     = { id: 'admin_1', userId: 'admin_1', supabaseUid: 'sb-test', organizationId: ORG_ID, role: UserRole.COMPANY_ADMIN }
const accountant     = { id: 'acc_1', userId: 'acc_1', supabaseUid: 'sb-test',   organizationId: ORG_ID, role: UserRole.ACCOUNTANT }
const agentActor     = { id: 'agent_1', userId: 'agent_1', supabaseUid: 'sb-test', organizationId: ORG_ID, role: UserRole.SALES_AGENT }

const baseDeal = {
  id:             DEAL_ID,
  organizationId: ORG_ID,
  status:         DealStatus.RESERVED,
  netSaleValue:   new Prisma.Decimal(1_000_000),
  customerId:     CUST_ID,
  unitId:         'unit_1',
  paymentPlan:    { totalAmount: new Prisma.Decimal(1_000_000) },
}

const basePlan = {
  id:               PLAN_ID,
  dealId:           DEAL_ID,
  organizationId:   ORG_ID,
  totalAmount:      1_000_000,
  downPayment:      200_000,
  remainingAmount:  800_000,
  installmentCount: 8,
  installmentAmount: 100_000,
  handoverAmount:   0,
  frequencyMonths:  1,
  startDate:        new Date('2026-09-01'),
  notes:            null,
  createdAt:        new Date(),
  updatedAt:        new Date(),
  deal:             { id: DEAL_ID, dealNumber: 'DEAL-202608-00001', status: DealStatus.RESERVED },
  installments:     [],
}

const baseInstallment = {
  id:              INST_ID,
  paymentPlanId:   PLAN_ID,
  dealId:          DEAL_ID,
  organizationId:  ORG_ID,
  dueDate:         new Date('2026-09-01'),
  amount:          100_000,
  paidAmount:      0,
  remainingAmount: 100_000,
  status:          InstallmentStatus.UPCOMING,
  paidAt:          null,
  overdueDays:     0,
  notes:           null,
  createdAt:       new Date(),
  updatedAt:       new Date(),
  payments:        [],
}

const basePayment = {
  id:              PAY_ID,
  organizationId:  ORG_ID,
  dealId:          DEAL_ID,
  installmentId:   INST_ID,
  customerId:      CUST_ID,
  amount:          100_000,
  currency:        'AED',
  method:          'BANK_TRANSFER',
  status:          'COMPLETED',
  referenceNumber: 'REF-001',
  receiptUrl:      null,
  paidAt:          new Date(),
  notes:           null,
  createdAt:       new Date(),
  updatedAt:       new Date(),
  deal:            { id: DEAL_ID, dealNumber: 'DEAL-202608-00001' },
  installment:     { id: INST_ID, dueDate: new Date('2026-09-01'), amount: 100_000 },
}

beforeEach(() => {
  vi.clearAllMocks()
  Object.values(mockTx).forEach((model: any) =>
    typeof model === 'function' ? model.mockReset() : Object.values(model).forEach((fn: any) => fn.mockReset()),
  )
  mockTx.payment.aggregate.mockResolvedValue({ _sum: { amount: null } })
  mockTx.organization.findUniqueOrThrow.mockResolvedValue({ currency: 'AED' })
})

// ─── createPaymentPlan ────────────────────────────────────────────────────────

describe('createPaymentPlan', () => {
  it('creates plan and generates installments', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue(baseDeal)
    ;(prisma.paymentPlan.findUnique as any).mockResolvedValueOnce(null).mockResolvedValue(basePlan)
    mockTx.paymentPlan.create.mockResolvedValue({ id: PLAN_ID })
    mockTx.installment.createMany.mockResolvedValue({ count: 8 })

    const result = await createPaymentPlan(adminActor, {
      dealId:           DEAL_ID,
      totalAmount:      1_000_000,
      downPayment:      200_000,
      handoverAmount:   0,
      installmentCount: 8,
      frequencyMonths:  1,
      startDate:        '2026-09-01T00:00:00.000Z',
    })

    expect(mockTx.paymentPlan.create).toHaveBeenCalledOnce()
    expect(mockTx.installment.createMany).toHaveBeenCalledOnce()
    const createData = mockTx.installment.createMany.mock.calls[0][0].data
    expect(createData).toHaveLength(8)
    expect(result).toMatchObject({ id: PLAN_ID })
  })

  it('adds down payment and handover rows that add up, keeping month ends', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue(baseDeal)
    ;(prisma.paymentPlan.findUnique as any).mockResolvedValueOnce(null).mockResolvedValue(basePlan)
    mockTx.paymentPlan.create.mockResolvedValue({ id: PLAN_ID })
    mockTx.installment.createMany.mockResolvedValue({ count: 4 })

    await createPaymentPlan(adminActor, {
      dealId: DEAL_ID, totalAmount: 1_000_000, downPayment: 100_000, handoverAmount: 200_000,
      installmentCount: 3, frequencyMonths: 1, startDate: '2027-01-31T12:00:00.000Z', fullSchedule: true,
    })

    const rows = mockTx.installment.createMany.mock.calls[0][0].data
    expect(rows.map((r: any) => Number(r.amount))).toEqual([100_000, 233_333.33, 233_333.33, 233_333.34, 200_000])
    expect(rows.slice(1).map((r: any) => r.dueDate.toISOString().slice(0, 10)))
      .toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
  })

  it('refuses a total that is not the sale price', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue(baseDeal)
    ;(prisma.paymentPlan.findUnique as any).mockResolvedValue(null)
    await expect(
      createPaymentPlan(adminActor, {
        dealId: DEAL_ID, totalAmount: 900_000, downPayment: 0, handoverAmount: 0, fullSchedule: true,
        installmentCount: 4, frequencyMonths: 1, startDate: '2027-01-01T00:00:00.000Z',
      }),
    ).rejects.toThrow('sale price')
  })

  it('throws if deal not found', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue(null)
    await expect(
      createPaymentPlan(adminActor, {
        dealId: DEAL_ID, totalAmount: 1_000_000, downPayment: 0,
        installmentCount: 4, frequencyMonths: 1, handoverAmount: 0, startDate: '2026-09-01T00:00:00.000Z',
      }),
    ).rejects.toThrow(NotFoundError)
  })

  it('throws ConflictError if plan already exists', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue(baseDeal)
    ;(prisma.paymentPlan.findUnique as any).mockResolvedValue({ id: PLAN_ID })
    await expect(
      createPaymentPlan(adminActor, {
        dealId: DEAL_ID, totalAmount: 1_000_000, downPayment: 0,
        installmentCount: 4, frequencyMonths: 1, handoverAmount: 0, startDate: '2026-09-01T00:00:00.000Z',
      }),
    ).rejects.toThrow(ConflictError)
  })

  it('throws ValidationError if down+handover exceeds total', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue(baseDeal)
    ;(prisma.paymentPlan.findUnique as any).mockResolvedValue(null)
    await expect(
      createPaymentPlan(adminActor, {
        dealId: DEAL_ID, totalAmount: 1_000_000,
        downPayment: 700_000, handoverAmount: 400_000,
        installmentCount: 4, frequencyMonths: 1,
        startDate: '2026-09-01T00:00:00.000Z',
      }),
    ).rejects.toThrow(ValidationError)
  })

  it('throws ConflictError if deal is CANCELLED', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue({ ...baseDeal, status: DealStatus.CANCELLED })
    ;(prisma.paymentPlan.findUnique as any).mockResolvedValue(null)
    await expect(
      createPaymentPlan(adminActor, {
        dealId: DEAL_ID, totalAmount: 1_000_000, downPayment: 0,
        installmentCount: 4, frequencyMonths: 1, handoverAmount: 0, startDate: '2026-09-01T00:00:00.000Z',
      }),
    ).rejects.toThrow(ConflictError)
  })
})

// ─── getPaymentPlan ───────────────────────────────────────────────────────────

describe('getPaymentPlan', () => {
  it('returns plan by dealId', async () => {
    ;(prisma.paymentPlan.findFirst as any).mockResolvedValue(basePlan)
    const result = await getPaymentPlan(adminActor, DEAL_ID)
    expect(result).toMatchObject({ id: PLAN_ID })
  })

  it('throws if not found', async () => {
    ;(prisma.paymentPlan.findFirst as any).mockResolvedValue(null)
    await expect(getPaymentPlan(adminActor, DEAL_ID)).rejects.toThrow(NotFoundError)
  })
})

// ─── updateInstallment ────────────────────────────────────────────────────────

describe('updateInstallment', () => {
  it('updates installment', async () => {
    ;(prisma.installment.findFirst as any).mockResolvedValue(baseInstallment)
    ;(prisma.installment.update as any).mockResolvedValue({ ...baseInstallment, notes: 'updated' })
    const result = await updateInstallment(accountant, INST_ID, { notes: 'updated' })
    expect(result).toMatchObject({ notes: 'updated' })
  })

  it('throws ForbiddenError for SALES_AGENT', async () => {
    ;(prisma.installment.findFirst as any).mockResolvedValue(baseInstallment)
    await expect(
      updateInstallment(agentActor, INST_ID, { notes: 'x' }),
    ).rejects.toThrow(ForbiddenError)
  })

  it('throws ConflictError if already PAID', async () => {
    ;(prisma.installment.findFirst as any).mockResolvedValue({
      ...baseInstallment, status: InstallmentStatus.PAID,
    })
    await expect(
      updateInstallment(accountant, INST_ID, { notes: 'x' }),
    ).rejects.toThrow(ConflictError)
  })
})

// ─── recordPayment ────────────────────────────────────────────────────────────

describe('recordPayment', () => {
  const input = {
    dealId:        DEAL_ID,
    installmentId: INST_ID,
    amount:        100_000,
    method:        'BANK_TRANSFER' as const,
    paidAt:        '2026-09-01T00:00:00.000Z',
  }

  it('records payment and marks installment PAID', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue(baseDeal)
    ;(prisma.installment.findFirst as any).mockResolvedValue({
      ...baseInstallment,
      amount: new Prisma.Decimal(100_000), paidAmount: new Prisma.Decimal(0),
    })
    mockTx.payment.create.mockResolvedValue(basePayment)
    mockTx.installment.update.mockResolvedValue({ ...baseInstallment, status: InstallmentStatus.PAID })
    mockTx.paymentPlan.findUnique.mockResolvedValue({ id: PLAN_ID })
    mockTx.installment.count.mockResolvedValue(0) // all paid
    mockTx.deal.update.mockResolvedValue({})

    const result = await recordPayment(accountant, input)
    expect(mockTx.payment.create).toHaveBeenCalledOnce()
    expect(mockTx.installment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: InstallmentStatus.PAID }),
      }),
    )
    expect(result).toMatchObject({ id: PAY_ID })
  })

  it('marks deal COMPLETED when all installments paid', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue(baseDeal)
    ;(prisma.installment.findFirst as any).mockResolvedValue({
      ...baseInstallment, amount: new Prisma.Decimal(100_000), paidAmount: new Prisma.Decimal(0),
    })
    mockTx.payment.create.mockResolvedValue(basePayment)
    mockTx.installment.update.mockResolvedValue({})
    mockTx.paymentPlan.findUnique.mockResolvedValue({ id: PLAN_ID })
    // 900,000 already received; this payment settles the plan total.
    mockTx.payment.aggregate
      .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal(900_000) } })
      .mockResolvedValue({ _sum: { amount: new Prisma.Decimal(1_000_000) } })
    mockTx.deal.update.mockResolvedValue({})

    await recordPayment(accountant, input)
    expect(mockTx.deal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: DealStatus.COMPLETED }),
      }),
    )
  })

  it('throws if deal is CANCELLED', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue({ ...baseDeal, status: DealStatus.CANCELLED })
    await expect(recordPayment(accountant, input)).rejects.toThrow(ConflictError)
  })

  it('throws if installment already PAID', async () => {
    ;(prisma.deal.findFirst as any).mockResolvedValue(baseDeal)
    ;(prisma.installment.findFirst as any).mockResolvedValue({
      ...baseInstallment,
      amount: new Prisma.Decimal(100_000), paidAmount: new Prisma.Decimal(100_000),
      status: InstallmentStatus.PAID,
    })
    await expect(recordPayment(accountant, input)).rejects.toThrow(ConflictError)
  })
})

// ─── voidPayment ──────────────────────────────────────────────────────────────

describe('voidPayment', () => {
  it('voids a COMPLETED payment and reverses installment', async () => {
    ;(prisma.payment.findFirst as any).mockResolvedValue({
      dealId: DEAL_ID,
    })
    mockTx.deal.findFirst.mockResolvedValue(baseDeal)
    mockTx.payment.findUniqueOrThrow.mockResolvedValue({
      status: 'COMPLETED', amount: new Prisma.Decimal(100_000), installmentId: INST_ID, notes: null,
    })
    mockTx.payment.update.mockResolvedValue({ ...basePayment, status: 'REFUNDED' })
    mockTx.installment.findUniqueOrThrow.mockResolvedValue({
      paidAmount: new Prisma.Decimal(100_000), amount: new Prisma.Decimal(100_000),
    })
    mockTx.installment.update.mockResolvedValue({})

    const result = await voidPayment(accountant, PAY_ID, 'error')
    expect(result).toMatchObject({ status: 'REFUNDED' })
    expect(mockTx.installment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: InstallmentStatus.UPCOMING }),
      }),
    )
  })

  it('throws if payment is not COMPLETED', async () => {
    ;(prisma.payment.findFirst as any).mockResolvedValue({
      dealId: DEAL_ID,
    })
    mockTx.deal.findFirst.mockResolvedValue(baseDeal)
    mockTx.payment.findUniqueOrThrow.mockResolvedValue({ status: 'REFUNDED', installmentId: null })
    await expect(voidPayment(accountant, PAY_ID, 'x')).rejects.toThrow(ConflictError)
  })

  it('throws ForbiddenError for SALES_AGENT', async () => {
    ;(prisma.payment.findFirst as any).mockResolvedValue({
      id: PAY_ID, status: 'COMPLETED', amount: 100_000, installmentId: null,
    })
    await expect(voidPayment(agentActor, PAY_ID, 'x')).rejects.toThrow(ForbiddenError)
  })
})

// ─── listPayments ─────────────────────────────────────────────────────────────

describe('listPayments', () => {
  it('returns paginated results', async () => {
    ;(prisma.payment.findMany as any).mockResolvedValue([basePayment])
    ;(prisma.payment.count as any).mockResolvedValue(1)
    const result = await listPayments(accountant, { page: 1, limit: 20 })
    expect(result.data).toHaveLength(1)
    expect(result.total).toBe(1)
  })
})
