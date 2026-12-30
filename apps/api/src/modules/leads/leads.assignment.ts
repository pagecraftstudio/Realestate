import { UserRole, UserStatus } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { lockOrgSettings } from '../../lib/org-settings.js'
import type { SalesRules } from '../../lib/sales-rules.js'

/** Picks the agent for a new lead nobody was chosen for; null when there is nobody. */
export async function autoAssign(
  organizationId: string,
  strategy: Exclude<SalesRules['leadAssignment'], 'OFF'>,
  teamId?: string,
): Promise<string | null> {
  const agents = await prisma.user.findMany({
    where: {
      organizationId,
      role: UserRole.SALES_AGENT,
      status: UserStatus.ACTIVE,
      ...(teamId ? { teamMemberships: { some: { teamId } } } : {}),
    },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  })
  if (agents.length === 0) return null

  if (strategy === 'LEAST_BUSY') {
    const counts = await prisma.lead.groupBy({
      by: ['assignedAgentId'],
      where: {
        organizationId,
        assignedAgentId: { in: agents.map((a) => a.id) },
        status: { notIn: ['WON', 'LOST'] },
        isArchived: false,
      },
      _count: { assignedAgentId: true },
    })
    const open = new Map(counts.map((c) => [c.assignedAgentId!, c._count.assignedAgentId ?? 0]))
    return agents.sort((a, b) => (open.get(a.id) ?? 0) - (open.get(b.id) ?? 0))[0]!.id
  }

  // Locked, so two leads arriving together do not get the same turn.
  return prisma.$transaction(async (tx) => {
    const settings = await lockOrgSettings(tx, organizationId)
    const turn = Number(settings['rrIndex'] ?? 0)
    await tx.organization.update({ where: { id: organizationId }, data: { settings: { ...settings, rrIndex: turn + 1 } } })
    return agents[turn % agents.length]!.id
  })
}
