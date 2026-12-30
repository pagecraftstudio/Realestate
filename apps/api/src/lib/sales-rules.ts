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

/** How this company holds units. Saved in Organization.settings.reservations. */
export interface ReservationRules {
  /** Days a hold lasts; also the longest an agent may set. Null is no limit. */
  holdDays: number | null
  /** Smallest deposit an agent may take; null is none required. */
  minDeposit: number | null
  /** An agent's hold cannot become a deal until someone approves it. */
  agentNeedsApproval: boolean
}

export const reservationRules = (settings: unknown): ReservationRules => ({
  holdDays: null,
  minDeposit: null,
  agentNeedsApproval: false,
  ...(settings as { reservations?: Partial<ReservationRules> } | null | undefined)?.reservations,
})

const DAY = 86_400_000

/** A manager may go outside the rules; an agent may not. */
export function assertHoldAllowed(actor: AuthUser, hold: { expiresAt?: Date | null; amount?: number | null }, now = Date.now()): void {
  if (actor.role !== 'SALES_AGENT') return
  const { holdDays, minDeposit } = actor.holds ?? reservationRules(null)
  if (minDeposit != null && (hold.amount ?? 0) < minDeposit) {
    throw new ForbiddenError(`The company requires a deposit of at least ${minDeposit}.`)
  }
  // One day of slack: a date picker means "until the end of that day".
  if (holdDays != null && hold.expiresAt && hold.expiresAt.getTime() > now + (holdDays + 1) * DAY) {
    throw new ForbiddenError(`A hold lasts at most ${holdDays} days. Ask a manager for longer.`)
  }
}

export const holdExpiry = (rules: ReservationRules | undefined, now = Date.now()): Date | undefined =>
  rules?.holdDays != null ? new Date(now + rules.holdDays * DAY) : undefined

/** For reads only. Writes keep their own-records scope. */
export const readScope = <T extends object>(actor: AuthUser, own: T): T | Record<string, never> =>
  actor.sales?.agentSeesAll ? {} : own

export function assertDiscountAllowed(actor: AuthUser, discountPct: number): void {
  const max = actor.sales?.maxAgentDiscountPct
  if (actor.role === 'SALES_AGENT' && max != null && discountPct > max + 1e-9) {
    throw new ForbiddenError(`Discount is above the company limit of ${max}%. Ask a manager.`)
  }
}
