import { randomUUID } from 'node:crypto'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import type { AuthUser } from '../../types/auth.js'
import { readWorkbook } from './import.sheet.js'
import { planImport } from './import.plan.js'

/** Checks an upload and, when `commit` is set and there are no errors, saves all of it or nothing. */
export async function runImport(actor: AuthUser, file: Buffer, commit: boolean) {
  const book = await readWorkbook(file)
  const organizationId = actor.organizationId

  return prisma.$transaction(
    async (tx) => {
      // One import per organization at a time, so a double click cannot create everything twice.
      if (commit) await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`import:${organizationId}`}))`
      const where = { organizationId }
      const plan = planImport(
        book,
        {
          projects: await tx.project.findMany({ where, select: { id: true, name: true } }),
          buildings: await tx.building.findMany({ where, select: { id: true, projectId: true, name: true } }),
          floors: await tx.floor.findMany({ where: { building: where }, select: { id: true, buildingId: true, floorNumber: true } }),
          units: await tx.unit.findMany({ where, select: { projectId: true, buildingId: true, unitNumber: true } }),
          clients: await tx.customer.findMany({ where, select: { phone: true, email: true } }),
        },
        organizationId,
      )
      const { create, ...report } = plan
      const nothing = Object.values(create).every((rows) => rows.length === 0)
      if (!commit || report.errors.length || nothing) return { ...report, imported: false }

      await tx.project.createMany({ data: create.projects })
      await tx.building.createMany({ data: create.buildings })
      await tx.floor.createMany({ data: create.floors })
      await tx.unit.createMany({ data: create.units })
      await tx.customer.createMany({ data: create.clients })
      // The ids make it possible to undo this import later.
      await writeAudit(tx, actor, 'CREATE', 'import', randomUUID(), undefined, {
        projects: create.projects.map((r) => r.id!),
        buildings: create.buildings.map((r) => r.id!),
        floors: create.floors.map((r) => r.id!),
        units: create.units.map((r) => r.id!),
        clients: create.clients.map((r) => r.id!),
      })
      return { ...report, imported: true }
    },
    { timeout: 60_000 },
  )
}
