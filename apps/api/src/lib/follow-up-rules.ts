import { z } from 'zod'

/** A company's own follow-up list. Saved in Organization.settings.followUpRules; a person still sends each message. */
export const followUpRulesSchema = z.array(z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(40),
  kind: z.enum(['late', 'due', 'viewings', 'leads']),
  /** late: at least this many days late; due and viewings: within this many days; leads: quiet this long. */
  days: z.number().int().min(0).max(365),
  minAmount: z.number().positive().nullable().default(null),
  /** May hold {name}, {company}, {amount} and {date}. */
  message: z.string().trim().min(1).max(600),
}).refine((r) => r.days > 0 || r.kind === 'due' || r.kind === 'viewings', { message: 'Days must be at least 1', path: ['days'] })).max(10)

export type FollowUpRule = z.infer<typeof followUpRulesSchema>[number]

export const followUpRules = (settings: unknown): FollowUpRule[] =>
  followUpRulesSchema.safeParse((settings as { followUpRules?: unknown } | null | undefined)?.followUpRules).data ?? []
