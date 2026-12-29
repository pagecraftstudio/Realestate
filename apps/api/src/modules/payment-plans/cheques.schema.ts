import { z } from 'zod'

const STATUSES = ['RECEIVED', 'DEPOSITED', 'CLEARED', 'BOUNCED', 'REPLACED', 'CANCELLED'] as const

const chequeFields = {
  chequeNumber: z.string().trim().min(1).max(50),
  bankName:     z.string().trim().min(1).max(100),
  amount:       z.number().positive().multipleOf(0.01).max(9_999_999_999_999),
  dueDate:      z.string().datetime(),
  notes:        z.string().max(2000).optional(),
}

export const createChequeSchema = z.object({
  dealId:        z.string().cuid(),
  installmentId: z.string().cuid().optional(),
  ...chequeFields,
})
export const replaceChequeSchema = z.object(chequeFields)

export const chequeStatusSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('DEPOSITED') }),
  z.object({ status: z.literal('CLEARED'), date: z.string().datetime() }),
  z.object({ status: z.literal('BOUNCED'), reason: z.string().trim().min(1).max(500) }),
  z.object({ status: z.literal('CANCELLED') }),
])

export const listChequesQuerySchema = z.object({
  status:      z.enum(STATUSES).optional(),
  dealId:      z.string().cuid().optional(),
  // Received cheques whose date has arrived.
  dueToDeposit: z.enum(['true']).optional(),
  page:        z.coerce.number().int().positive().default(1),
  limit:       z.coerce.number().int().positive().max(100).default(30),
})

export type CreateChequeInput = z.infer<typeof createChequeSchema>
export type ReplaceChequeInput = z.infer<typeof replaceChequeSchema>
export type ChequeStatusInput = z.infer<typeof chequeStatusSchema>
export type ListChequesQuery = z.infer<typeof listChequesQuerySchema>
