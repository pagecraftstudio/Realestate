import type { Prisma } from '@prisma/client'

/** Reads Organization.settings and holds the row until the transaction ends. */
export async function lockOrgSettings(tx: Prisma.TransactionClient, organizationId: string): Promise<Prisma.JsonObject> {
  await tx.$queryRaw`SELECT id FROM organizations WHERE id = ${organizationId} FOR UPDATE`
  const { settings } = await tx.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { settings: true } })
  return (settings ?? {}) as Prisma.JsonObject
}
