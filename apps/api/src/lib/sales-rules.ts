import type { AuthUser } from '../types/auth.js'
import { ForbiddenError } from './rbac.js'

export const LEAD_ASSIGNMENT = ['OFF', 'ROUND_ROBIN', 'LEAST_BUSY'] as const

/** How this company sells. Saved in Organization.settings.sales. */
export interface SalesRules {
  /** Agents may look at colleagues' records. Changing them stays limited to their own. */
  agentSeesAll: boolean
  /** Highest discount off the unit price an agent may put forward; null is no limit. */
  maxAgentDiscountPct: number | null
  leadAssignment: (typeof LEAD_ASSIGNMENT)[number]
}

export const salesRules = (settings: unknown): SalesRules => ({
  agentSeesAll: false,
  maxAgentDiscountPct: null,
  leadAssignment: 'OFF',
  ...(settings as { sales?: Partial<SalesRules> } | null | undefined)?.sales,
})

/** For reads only. Writes keep their own-records scope. */
export const readScope = <T extends object>(actor: AuthUser, own: T): T | Record<string, never> =>
  actor.sales?.agentSeesAll ? {} : own

export function assertDiscountAllowed(actor: AuthUser, discountPct: number): void {
  const max = actor.sales?.maxAgentDiscountPct
  if (actor.role === 'SALES_AGENT' && max != null && discountPct > max + 1e-9) {
    throw new ForbiddenError(`Discount is above the company limit of ${max}%. Ask a manager.`)
  }
}
