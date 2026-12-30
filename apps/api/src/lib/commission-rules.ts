import { CommissionStatus, type Prisma } from '@prisma/client'
import type { AuthUser } from '../types/auth.js'
import { isOwner } from './permissions.js'

/** How this company pays commission. Saved in Organization.settings.commissions. */
export interface CommissionSettings {
  /** Percent of the net sale value. */
  agentRate: number
  managerRate: number
  /** Roles that may approve, and that may mark payable or paid. Empty: anyone who manages commissions. */
  approverRoles: string[]
  payerRoles: string[]
}

export const commissionRules = (settings: unknown): CommissionSettings => ({
  agentRate: 0,
  managerRate: 0,
  approverRoles: [],
  payerRoles: [],
  ...(settings as { commissions?: Partial<CommissionSettings> } | null | undefined)?.commissions,
})

/** A manager share is owed only when the deal has a manager. */
export function commissionAmounts(netSaleValue: Prisma.Decimal | number, agentRate: number, managerRate: number, hasManager: boolean) {
  const share = (rate: number) => Math.round(Number(netSaleValue) * rate) / 100
  const mRate = hasManager ? managerRate : 0
  const agentAmount = share(agentRate)
  const managerAmount = share(mRate)
  return { agentRate, managerRate: mRate, agentAmount, managerAmount, totalAmount: Math.round((agentAmount + managerAmount) * 100) / 100 }
}

export function mayMoveCommission(actor: AuthUser, to: CommissionStatus): boolean {
  if (isOwner(actor.role)) return true
  const rules = actor.commissions ?? commissionRules(null)
  const roles = to === CommissionStatus.PAYABLE || to === CommissionStatus.PAID ? rules.payerRoles : rules.approverRoles
  return roles.length === 0 || roles.includes(actor.role)
}
