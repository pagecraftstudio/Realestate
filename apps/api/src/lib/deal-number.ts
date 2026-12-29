import type { Prisma } from '@prisma/client'

/**
 * Next running number of DEAL-YYYYMM-#####. Read from the highest one in use, not a count,
 * so undoing an import cannot hand out a number that already exists.
 * The caller must hold the per-organization advisory lock.
 */
export async function nextDealSequence(tx: Prisma.TransactionClient, organizationId: string): Promise<number> {
  const last = await tx.deal.findFirst({
    where: { organizationId, dealNumber: { startsWith: 'DEAL-' } },
    orderBy: { dealNumber: 'desc' },
    select: { dealNumber: true },
  })
  return Number(last?.dealNumber.split('-')[2] ?? 0) + 1
}
