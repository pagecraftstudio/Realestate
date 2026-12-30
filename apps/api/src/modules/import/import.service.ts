import { randomUUID } from 'node:crypto'
import { Prisma, type UnitStatus } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { nextDealSequence } from '../../lib/deal-number.js'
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
          units: await tx.unit.findMany({ where, select: { id: true, projectId: true, buildingId: true, unitNumber: true, price: true, status: true } }),
          clients: await tx.customer.findMany({ where, select: { id: true, phone: true, email: true } }),
          soldUnitIds: (await tx.deal.findMany({ where: { ...where, status: { not: 'CANCELLED' } }, select: { unitId: true } })).map((d) => d.unitId),
          reservedUnitIds: (await tx.reservation.findMany({ where: { ...where, status: 'ACTIVE' }, select: { unitId: true } })).map((r) => r.unitId),
        },
        organizationId,
      )
      const { create, unitChanges, ...report } = plan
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

      if (create.deals.length) {
        // The same lock the deals screen takes before numbering a new deal.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${organizationId}))`
        // Units already saved: refuse if anyone changed one since it was read above.
        for (const { id, from, to } of unitChanges) {
          const { count } = await tx.unit.updateMany({ where: { id, organizationId, status: from }, data: { status: to } })
          if (!count) throw new AppError('changedWhileImporting', 409)
        }
        const first = await nextDealSequence(tx, organizationId)
        const month = `${at.getUTCFullYear()}${String(at.getUTCMonth() + 1).padStart(2, '0')}`
        const { currency } = await tx.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { currency: true } })
        const deals = create.deals.map((d, n) => ({
          ...d, organizationId, agentId: actor.userId, dealNumber: `DEAL-${month}-${String(first + n).padStart(5, '0')}`,
        }))
        await tx.deal.createMany({ data: stamp(deals) })
        await tx.paymentPlan.createMany({ data: stamp(create.plans) })
        await tx.installment.createMany({ data: stamp(create.installments) })
        await tx.payment.createMany({ data: stamp(create.payments.map((p) => ({ ...p, currency }))) })
      }
      // The ids make it possible to undo this import later.
      await writeAudit(tx, actor, 'CREATE', 'import', randomUUID(), undefined, {
        projects: create.projects.map((r) => r.id!),
        buildings: create.buildings.map((r) => r.id!),
        floors: create.floors.map((r) => r.id!),
        units: create.units.map((r) => r.id!),
        clients: create.clients.map((r) => r.id!),
        deals: create.deals.map((r) => r.id),
        installments: create.installments.map((r) => r.id!),
        payments: create.payments.map((r) => r.id!),
        unitChanges,
        at: at.toISOString(),
      })
      return { ...report, imported: true }
    },
    { timeout: 60_000 },
  )
}

type ImportRecord = Record<'projects' | 'buildings' | 'floors' | 'units' | 'clients', string[]> & {
  // Missing on imports made before deals could be imported.
  deals?: string[]
  installments?: string[]
  payments?: string[]
  unitChanges?: { id: string; from: UnitStatus; to: UnitStatus }[]
  at?: string
}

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
          deals: ids.deals?.length ?? 0,
          installments: ids.installments?.length ?? 0,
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
      const record = log.after as unknown as ImportRecord
      const { projects, buildings, floors, units, clients, at } = record
      const { deals = [], installments = [], payments = [], unitChanges = [] } = record
      const changedUnits = unitChanges.map((u) => u.id)

      // Row locks, so nothing can be attached to these records between the checks and the delete.
      await tx.$queryRaw`SELECT id FROM "projects" WHERE id = ANY(${projects}) FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM "buildings" WHERE id = ANY(${buildings}) FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM "floors" WHERE id = ANY(${floors}) FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM "units" WHERE id = ANY(${[...units, ...changedUnits]}) FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM "deals" WHERE id = ANY(${deals}) FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM "customers" WHERE id = ANY(${clients}) FOR UPDATE`

      const unit = { unitId: { in: units } }
      const customer = { customerId: { in: clients } }
      const either = { OR: [unit, customer] }
      const related = { relatedId: { in: [...projects, ...buildings, ...floors, ...units, ...clients, ...deals, ...installments] } }
      // The import's own deals and payments do not count as use.
      const otherDeal = { ...either, id: { notIn: deals } }
      const own = { dealId: { in: deals } }
      const uses = [
        () => tx.viewing.count({ where: either }),
        () => tx.offer.count({ where: either }),
        () => tx.reservation.count({ where: either }),
        () => tx.deal.count({ where: otherDeal }),
        () => tx.contract.count({ where: { OR: [unit, customer, own] } }),
        () => tx.commission.count({ where: own }),
        () => tx.cheque.count({ where: own }),
        () => tx.rescheduleRequest.count({ where: own }),
        () => tx.refund.count({ where: own }),
        () => tx.reservation.count({ where: own }),
        () => tx.installment.count({ where: { ...own, id: { notIn: installments } } }),
        // A new deal by hand on a unit this import had marked sold would be left inconsistent.
        () => tx.deal.count({ where: { unitId: { in: changedUnits }, id: { notIn: deals } } }),
        () => tx.customerSavedUnit.count({ where: either }),
        () => tx.leadSavedUnit.count({ where: unit }),
        () => tx.propertyMatchResult.count({ where: unit }),
        () => tx.propertyMatchRequest.count({ where: customer }),
        () => tx.payment.count({ where: { OR: [customer, own], id: { notIn: payments } } }),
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
        (await tx.customer.count(edited(clients))) +
        (await tx.deal.count(edited(deals))) +
        (await tx.installment.count(edited(installments))) +
        (await tx.payment.count(edited(payments)))
      if (changed) throw new AppError('changed', 409)

      await tx.payment.deleteMany({ where: { organizationId, id: { in: payments } } })
      await tx.installment.deleteMany({ where: { organizationId, id: { in: installments } } })
      await tx.paymentPlan.deleteMany({ where: { organizationId, dealId: { in: deals } } })
      await tx.deal.deleteMany({ where: { organizationId, id: { in: deals } } })
      for (const { id, from, to } of unitChanges) {
        const { count } = await tx.unit.updateMany({ where: { id, organizationId, status: to }, data: { status: from } })
        if (!count) throw new AppError('changed', 409)
      }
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
