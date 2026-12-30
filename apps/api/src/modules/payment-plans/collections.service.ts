import { prisma } from '../../lib/prisma.js'
import { collectionRules } from '../../lib/collection-rules.js'
import type { AuthUser } from '../../types/auth.js'

type Money = { amount: number; count: number }

/**
 * What is late, what is expected in the next six months, and the cheques in hand.
 * A day is a UTC day, the same rule the overdue job uses. Sums are for display only.
 */
export async function collectionsSummary(actor: AuthUser) {
  const org = actor.organizationId
  const rules = actor.collections ?? collectionRules(null)
  const grace = rules.graceDays
  const [rows, months, cheques] = await Promise.all([
    // Overdue by age, and overdue / next 30 days, per project.
    prisma.$queryRaw<{ project: string; bucket: string; amount: number; count: number; monthly: number }[]>`
      SELECT p.name AS project,
        CASE
          WHEN t.day - i.due_date::date <= ${grace}::int THEN 'next30'
          WHEN t.day - i.due_date::date <= 30 THEN 'd30'
          WHEN t.day - i.due_date::date <= 60 THEN 'd60'
          WHEN t.day - i.due_date::date <= 90 THEN 'd90'
          ELSE 'older'
        END AS bucket,
        sum(i.remaining_amount)::float8 AS amount, count(*)::int AS count,
        sum(i.remaining_amount * ceil((t.day - i.due_date::date) / 30.0))::float8 AS monthly
      FROM installments i
      CROSS JOIN (SELECT (now() AT TIME ZONE 'UTC')::date AS day) t
      JOIN deals d ON d.id = i.deal_id
      JOIN units u ON u.id = d.unit_id
      JOIN projects p ON p.id = u.project_id
      WHERE i.organization_id = ${org} AND i.status NOT IN ('PAID', 'CANCELLED') AND d.status <> 'CANCELLED'
        AND i.remaining_amount > 0 AND i.due_date::date <= t.day + 30
      GROUP BY p.id, p.name, 2`,
    prisma.$queryRaw<({ month: string } & Money)[]>`
      SELECT to_char(i.due_date, 'YYYY-MM') AS month, sum(i.remaining_amount)::float8 AS amount, count(*)::int AS count
      FROM installments i
      CROSS JOIN (SELECT (now() AT TIME ZONE 'UTC')::date AS day) t
      JOIN deals d ON d.id = i.deal_id
      WHERE i.organization_id = ${org} AND i.status NOT IN ('PAID', 'CANCELLED') AND d.status <> 'CANCELLED'
        AND i.remaining_amount > 0 AND i.due_date::date >= t.day
        AND i.due_date < date_trunc('month', t.day) + interval '6 months'
      GROUP BY 1 ORDER BY 1`,
    prisma.cheque.aggregate({
      where: { organizationId: org, status: { in: ['RECEIVED', 'DEPOSITED'] } },
      _sum: { amount: true },
      _count: true,
    }),
  ])

  const aging: Record<'d30' | 'd60' | 'd90' | 'older', Money> = {
    d30: { amount: 0, count: 0 }, d60: { amount: 0, count: 0 }, d90: { amount: 0, count: 0 }, older: { amount: 0, count: 0 },
  }
  const overdue: Money = { amount: 0, count: 0 }
  const next30: Money = { amount: 0, count: 0 }
  const projects = new Map<string, { name: string; overdue: number; next30: number }>()
  const cents = (a: number, b: number) => Math.round((a + b) * 100) / 100
  const add = (to: Money, row: Money) => {
    to.amount = cents(to.amount, row.amount)
    to.count += row.count
  }

  let lateFees = 0
  for (const row of rows) {
    const project = projects.get(row.project) ?? { name: row.project, overdue: 0, next30: 0 }
    projects.set(row.project, project)
    if (row.bucket === 'next30') {
      add(next30, row)
      project.next30 = cents(project.next30, row.amount)
    } else {
      add(overdue, row)
      if (rules.lateFeeType === 'FIXED') lateFees = cents(lateFees, row.count * rules.lateFeeValue)
      if (rules.lateFeeType === 'PERCENT_PER_MONTH') lateFees = cents(lateFees, row.monthly * (rules.lateFeeValue / 100))
      add(aging[row.bucket as keyof typeof aging], row)
      project.overdue = cents(project.overdue, row.amount)
    }
  }

  return {
    overdue,
    next30,
    lateFees,
    cheques: { amount: Number(cheques._sum.amount ?? 0), count: cheques._count },
    aging,
    months,
    projects: [...projects.values()].sort((a, b) => b.overdue - a.overdue || b.next30 - a.next30),
  }
}
