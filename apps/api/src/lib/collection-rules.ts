/** How this company chases money. Saved in Organization.settings.collections. */
export interface CollectionRules {
  /** Days after the due date before an installment counts as overdue. */
  graceDays: number
  lateFeeType: 'NONE' | 'FIXED' | 'PERCENT_PER_MONTH'
  lateFeeValue: number
  /** Whether a bounced cheque may go to the bank again. */
  redepositBounced: boolean
  /** Roles that may approve a reschedule, besides the owner. Empty: anyone who manages installments. */
  rescheduleApproverRoles: string[]
}

export const collectionRules = (settings: unknown): CollectionRules => ({
  graceDays: 0,
  lateFeeType: 'NONE',
  lateFeeValue: 0,
  redepositBounced: true,
  rescheduleApproverRoles: [],
  ...(settings as { collections?: Partial<CollectionRules> } | null | undefined)?.collections,
})

/**
 * The late fee the company's rule comes to today. Shown to staff, not added to the balance.
 * A percentage is charged per started month, counted from the due date.
 * shortcut: nothing is stored or collected; add fee records when companies need to bill them.
 */
export function lateFee(rules: CollectionRules, remaining: number, daysLate: number): number {
  if (daysLate <= rules.graceDays || remaining <= 0 || rules.lateFeeType === 'NONE') return 0
  const fee = rules.lateFeeType === 'FIXED'
    ? rules.lateFeeValue
    : remaining * (rules.lateFeeValue / 100) * Math.ceil(daysLate / 30)
  return Math.round(fee * 100) / 100
}
