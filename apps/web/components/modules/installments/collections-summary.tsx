'use client'

import { useLocale, useTranslations } from 'next-intl'
import { AlertTriangle, CalendarClock, Landmark } from 'lucide-react'
import { StatCard } from '@/components/ui/stat-card'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { useCollectionsSummary } from '@/lib/hooks/use-installments'
import { useFormatters } from '@/lib/hooks/use-formatters'

const AGES = ['d30', 'd60', 'd90', 'older'] as const

function Breakdown({ title, head, rows }: { title: string; head?: string[]; rows: [string, ...string[]][] }) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h2 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground">{title}</h2>
      <table className="w-full text-sm">
        {head && (
          <thead>
            <tr className="text-xs text-muted-foreground">
              {head.map((h, n) => <th key={h} scope="col" className={n ? 'pb-1 ps-3 text-end font-medium' : 'sr-only'}>{h}</th>)}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label} className="border-t border-border/60 first:border-t-0">
              <th scope="row" className="py-1.5 text-start font-normal text-foreground">{label}</th>
              {values.map((v, n) => <td key={n} className="py-1.5 ps-3 text-end tabular-nums whitespace-nowrap">{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export function CollectionsSummary() {
  const t = useTranslations('installments.summary')
  const locale = useLocale()
  const { formatAmount, formatNumber } = useFormatters()
  const { data, isLoading, isError, refetch } = useCollectionsSummary()

  if (isError) return <LoadErrorBanner onRetry={() => void refetch()} />

  const monthName = (month: string) =>
    new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${month}-01T00:00:00Z`))
  const card = (value?: { amount: number; count: number }) => ({
    value: formatAmount(value?.amount ?? 0),
    sub: t('count', { count: formatNumber(value?.count ?? 0) }),
    loading: isLoading,
  })

  return (
    <div className="mb-6 space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={t('overdue')}
          icon={AlertTriangle}
          accent="red"
          {...card(data?.overdue)}
          {...(!!data?.lateFees && { sub: `${t('count', { count: formatNumber(data.overdue.count) })} · ${t('lateFees', { amount: formatAmount(data.lateFees) })}` })}
        />
        <StatCard label={t('next30')} icon={CalendarClock} accent="amber" {...card(data?.next30)} />
        <StatCard label={t('cheques')} icon={Landmark} {...card(data?.cheques)} />
      </div>
      {data && (data.overdue.count > 0 || data.months.length > 0) && (
        <div className="grid items-start gap-3 lg:grid-cols-3">
          <Breakdown title={t('aging')} rows={AGES.map((a) => [t(`ages.${a}`), formatAmount(data.aging[a].amount)])} />
          <Breakdown
            title={t('expected')}
            rows={data.months.map((m) => [monthName(m.month), formatAmount(m.amount)])}
          />
          <Breakdown
            title={t('byProject')}
            head={[t('project'), t('overdue'), t('next30')]}
            rows={data.projects.map((p) => [p.name, formatAmount(p.overdue), formatAmount(p.next30)])}
          />
        </div>
      )}
    </div>
  )
}
