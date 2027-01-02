// ─── Phase 20C types ──────────────────────────────────────────────────────────

import type { PipelineStage } from './contracts/pipeline-stages'
import type { DealStatus } from './contracts/deal-statuses'
export type { PipelineStage, DealStatus }

export type InstallmentStatus = 'UPCOMING' | 'DUE' | 'PARTIALLY_PAID' | 'OVERDUE' | 'PAID' | 'CANCELLED'
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'CARD' | 'CHEQUE' | 'OTHER'
export type CommissionStatus = 'PENDING' | 'APPROVED' | 'PAYABLE' | 'PAID' | 'CANCELLED'

export interface PaymentPlan {
  id: string
  dealId: string
  organizationId: string
  totalAmount: string
  downPayment: string
  downPaymentPct: string
  installmentCount: number
  frequency: string
  startDate: string | null
  notes: string | null
  createdAt: string
  installments?: Installment[]
}

export interface Installment {
  id: string
  paymentPlanId: string
  dealId: string
  organizationId: string
  installmentNumber: number
  dueDate: string
  amount: string
  status: InstallmentStatus
  remainingAmount: string
  lateFee?: number
  dealNumber?: string
  paidAt: string | null
  paidAmount: string | null
  notes: string | null
  payments?: Payment[]
}

export interface Payment {
  id: string
  dealId: string
  installmentId: string | null
  organizationId: string
  amount: string
  currency: string
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED'
  method: PaymentMethod
  referenceNumber: string | null
  receiptUrl: string | null
  paidAt: string
  notes: string | null
  payer?: string | null
  createdAt: string
  deal?: { id: string; dealNumber: string; customer: { fullName: string }; unit?: { unitNumber: string; project: { name: string } } }
  installment?: { id: string; installmentNumber: number; dueDate: string } | null
  recordedBy?: { id: string; profile: { firstName: string | null; lastName: string | null } | null }
}

export interface Commission {
  id: string
  dealId: string
  agentId: string
  managerId: string | null
  organizationId: string
  agentRate: string
  managerRate: string | null
  agentAmount: string
  managerAmount: string | null
  totalAmount: string
  status: CommissionStatus
  approvedAt: string | null
  paidAt: string | null
  notes: string | null
  createdAt: string
  deal: { id: string; dealNumber: string; netSaleValue: string; customer: { fullName: string } }
  agent: { id: string; profile: { firstName: string | null; lastName: string | null; avatarUrl: string | null } | null }
  manager?: { id: string; profile: { firstName: string | null; lastName: string | null } | null } | null
}

export interface DealDetail {
  reservation?: { id: string; reservationAmount: number | string | null } | null
  id: string
  organizationId: string
  dealNumber: string
  customerId: string
  unitId: string
  agentId: string | null
  netSaleValue: string
  status: DealStatus
  pipelineStage: PipelineStage
  signedAt: string | null
  completedAt: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
  customer: { id: string; fullName: string; phone: string | null; email: string | null }
  unit: {
    id: string
    unitNumber: string
    unitType: string
    area: string | null
    price: string
    project: { id: string; name: string; city: string | null }
    building: { id: string; name: string } | null
  }
  agent: { id: string; profile: { firstName: string | null; lastName: string | null; avatarUrl: string | null } | null } | null
  paymentPlan: PaymentPlan | null
  installments: Installment[]
  payments: Payment[]
  refunds: { id: string; amount: string; method: PaymentMethod; referenceNumber: string | null; reason: string; paidAt: string }[]
  commission: Commission | null
}
