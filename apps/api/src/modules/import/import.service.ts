import { randomUUID } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import type { AuthUser } from '../../types/auth.js'
import { readWorkbook } from './import.sheet.js'
import { planImport } from './import.plan.js'
import { AppError } from './import.types.js'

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

      // The same time in both columns, so undo can tell a row was edited by updatedAt != createdAt.
      const at = new Date()
      const stamp = <T>(rows: T[]) => rows.map((r) => ({ ...r, createdAt: at, updatedAt: at }))
      await tx.project.createMany({ data: stamp(create.projects) })
      await tx.building.createMany({ data: stamp(create.buildings) })
      await tx.floor.createMany({ data: create.floors })
      await tx.unit.createMany({ data: stamp(create.units) })
      await tx.customer.createMany({ data: stamp(create.clients) })
      // The ids make it possible to undo this import later.
      await writeAudit(tx, actor, 'CREATE', 'import', randomUUID(), undefined, {
        projects: create.projects.map((r) => r.id!),
        buildings: create.buildings.map((r) => r.id!),
        floors: create.floors.map((r) => r.id!),
        units: create.units.map((r) => r.id!),
        clients: create.clients.map((r) => r.id!),
        at: at.toISOString(),
      })
      return { ...report, imported: true }
    },
    { timeout: 60_000 },
  )
}

type ImportRecord = Record<'projects' | 'buildings' | 'floors' | 'units' | 'clients', string[]> & { at?: string }

export async function listImports(organizationId: string) {
  const logs = await prisma.auditLog.findMany({
    where: { organizationId, entityType: 'import' },
    orderBy: { createdAt: 'desc' },
  })
  const undone = new Set(logs.filter((l) => l.action === 'DELETE').map((l) => l.entityId))
  return logs
    .filter((l) => l.action === 'CREATE' && !undone.has(l.entityId))
    .map((l) => {
      const ids = l.after as unknown as ImportRecord
      return {
        id: l.entityId,
        createdAt: l.createdAt,
        counts: {
          projects: ids.projects.length,
          buildings: ids.buildings.length,
          units: ids.units.length,
          clients: ids.clients.length,
        },
      }
    })
}

/** Removes what one import created, or nothing if any of it has been used or edited since. */
export async function undoImport(actor: AuthUser, importId: string) {
  const organizationId = actor.organizationId

  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`import:${organizationId}`}))`
      const logs = await tx.auditLog.findMany({ where: { organizationId, entityType: 'import', entityId: importId } })
      const log = logs.find((l) => l.action === 'CREATE')
      if (!log || logs.some((l) => l.action === 'DELETE')) throw new AppError('notFound', 404)
      const { projects, buildings, floors, units, clients, at } = log.after as unknown as ImportRecord

      // Row locks, so nothing can be attached to these records between the checks and the delete.
      await tx.$queryRaw`SELECT id FROM "projects" WHERE id = ANY(${projects}) FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM "buildings" WHERE id = ANY(${buildings}) FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM "floors" WHERE id = ANY(${floors}) FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM "units" WHERE id = ANY(${units}) FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM "customers" WHERE id = ANY(${clients}) FOR UPDATE`

      const unit = { unitId: { in: units } }
      const customer = { customerId: { in: clients } }
      const either = { OR: [unit, customer] }
      const related = { relatedId: { in: [...projects, ...buildings, ...floors, ...units, ...clients] } }
      const uses = [
        () => tx.viewing.count({ where: either }),
        () => tx.offer.count({ where: either }),
        () => tx.reservation.count({ where: either }),
        () => tx.deal.count({ where: either }),
        () => tx.contract.count({ where: either }),
        () => tx.customerSavedUnit.count({ where: either }),
        () => tx.leadSavedUnit.count({ where: unit }),
        () => tx.propertyMatchResult.count({ where: unit }),
        () => tx.propertyMatchRequest.count({ where: customer }),
        () => tx.payment.count({ where: customer }),
        () => tx.communication.count({ where: customer }),
        () => tx.task.count({ where: related }),
        () => tx.document.count({ where: related }),
        // Anything added by hand under an imported project, building or floor would be deleted with it.
        () => tx.building.count({ where: { projectId: { in: projects }, id: { notIn: buildings } } }),
        () => tx.floor.count({ where: { buildingId: { in: buildings }, id: { notIn: floors } } }),
        () => tx.unit.count({
          where: {
            OR: [{ projectId: { in: projects } }, { buildingId: { in: buildings } }, { floorId: { in: floors } }],
            id: { notIn: units },
          },
        }),
        () => tx.paymentPlanTemplate.count({ where: { projectId: { in: projects } } }),
      ]
      for (const count of uses) if (await count()) throw new AppError('inUse', 409)

      // Imports made before `at` was recorded allow a minute for the columns to differ.
      const latest = at ? new Date(at) : new Date(log.createdAt.getTime() + 60_000)
      const edited = (ids: string[]) => ({ where: { id: { in: ids }, updatedAt: { gt: latest } } })
      const changed =
        (await tx.project.count(edited(projects))) +
        (await tx.building.count(edited(buildings))) +
        (await tx.unit.count(edited(units))) +
        (await tx.customer.count(edited(clients)))
      if (changed) throw new AppError('changed', 409)

      await tx.unit.deleteMany({ where: { organizationId, id: { in: units } } })
      await tx.floor.deleteMany({ where: { building: { organizationId }, id: { in: floors } } })
      await tx.building.deleteMany({ where: { organizationId, id: { in: buildings } } })
      await tx.project.deleteMany({ where: { organizationId, id: { in: projects } } })
      await tx.customer.deleteMany({ where: { organizationId, id: { in: clients } } })
      await writeAudit(tx, actor, 'DELETE', 'import', importId, log.after as Prisma.InputJsonValue)
    },
    { timeout: 60_000 },
  )
}
