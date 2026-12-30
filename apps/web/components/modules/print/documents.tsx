'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { useDeal } from '@/lib/hooks/use-deals'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { Payment } from '@/lib/types-20c'
import { useAuthStore } from '@/stores/auth.store'

/** Money on paper keeps the piasters. */
function useMoney() {
  const { formatMoney } = useFormatters()
  return (amount: number | string, currency: string) => formatMoney(amount, currency, { maximumFractionDigits: 2 })
}

/** Always black on white, whatever the screen theme is, so it prints the same. */
function Sheet({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTranslations('payments.doc')
  const company = useAuthStore((s) => s.user?.organization?.name)
  return (
    <div className="min-h-screen bg-white p-6 text-black">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="flex items-start justify-between gap-4 border-b border-black/20 pb-4">
          <div>
            <p className="text-lg font-semibold">{company}</p>
            <h1 className="text-sm">{title}</h1>
          </div>
          <Button type="button" className="print:hidden" onClick={() => window.print()}>{t('print')}</Button>
        </header>
        {children}
      </div>
    </div>
  )
}

function Rows({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-black/60">{label}</dt>
          <dd className="text-end font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Receipt({ paymentId }: { paymentId: string }) {
  const t = useTranslations('payments.doc')
  const tPayments = useTranslations('payments')
  const { formatDate } = useFormatters()
  const money = useMoney()
  const { data: p, isLoading, isError, refetch } = useQuery({
    queryKey: ['payments', paymentId],
    queryFn: async () => (await api.get<Payment>(`/api/v1/payments/${paymentId}`)).data,
  })

  if (isLoading) return <Skeleton className="m-6 h-64" />
  if (isError || !p) return <LoadErrorBanner onRetry={() => void refetch()} />

  return (
    <Sheet title={t('receipt')}>
      {p.status !== 'COMPLETED' && <p className="border-2 border-black p-3 text-center font-semibold">{t('notValid')}</p>}
      <Rows rows={[
        // shortcut: derived from the payment id, not a running serial; add a sequence if the accountant needs one.
        [t('number'), <span dir="ltr" key="n">{p.id.slice(-8).toUpperCase()}</span>],
        [t('date'), formatDate(p.paidAt)],
        [t('customer'), p.deal?.customer.fullName ?? '—'],
        [t('unit'), p.deal?.unit ? `${p.deal.unit.unitNumber} · ${p.deal.unit.project.name}` : '—'],
        [t('deal'), <span dir="ltr" key="d">{p.deal?.dealNumber}</span>],
        [t('method'), tPayments(`methods.${p.method}`)],
        ...(p.referenceNumber ? [[t('reference'), p.referenceNumber] as [string, React.ReactNode]] : []),
        [t('amount'), <span key="a" className="text-xl">{money(p.amount, p.currency)}</span>],
      ]} />
      <p className="pt-12 text-sm">{t('signature')}: ______________________</p>
    </Sheet>
  )
}

export function Statement({ dealId }: { dealId: string }) {
  const t = useTranslations('payments.doc')
  const tPayments = useTranslations('payments')
  const tStatus = useTranslations('installments.statuses')
  const { formatDate } = useFormatters()
  const money = useMoney()
  const currency = useAuthStore((s) => s.user?.organization?.currency)
  const { data: deal, isLoading, isError, refetch } = useDeal(dealId)

  if (isLoading) return <Skeleton className="m-6 h-64" />
  if (isError || !deal || !currency) return <LoadErrorBanner onRetry={() => void refetch()} />

  // Reversed payments are not money received.
  const payments = deal.payments.filter((p) => p.status === 'COMPLETED').reverse()
  const paid = payments.reduce((sum, p) => sum + Number(p.amount), 0)
  const refunded = deal.refunds.reduce((sum, r) => sum + Number(r.amount), 0)
  const m = (v: number | string) => money(v, currency)
  const cell = 'border-b border-black/15 py-1.5 pe-3 text-start tabular-nums last:pe-0 last:text-end'

  return (
    <Sheet title={t('statement')}>
      <Rows rows={[
        [t('date'), formatDate(new Date())],
        [t('customer'), deal.customer.fullName],
        [t('unit'), `${deal.unit.unitNumber} · ${deal.unit.project.name}`],
        [t('deal'), <span dir="ltr" key="d">{deal.dealNumber}</span>],
        [t('price'), m(deal.netSaleValue)],
        ...(Number(deal.paymentPlan?.downPayment) > 0 ? [[t('down'), m(deal.paymentPlan!.downPayment)] as [string, React.ReactNode]] : []),
        [t('paid'), m(paid)],
        ...(refunded ? [[t('refunded'), m(refunded)] as [string, React.ReactNode]] : []),
        // A cancelled deal owes nothing.
        [t('remaining'), m(deal.status === 'CANCELLED' ? 0 : Number(deal.netSaleValue) - paid)],
      ]} />

      {deal.installments.length > 0 && (
        <table className="w-full text-sm">
          <caption className="pb-1 text-start font-semibold">{t('schedule')}</caption>
          <thead>
            <tr>{['dueDate', 'amount', 'status', 'left'].map((k) => <th key={k} className={cell}>{t(k)}</th>)}</tr>
          </thead>
          <tbody>
            {deal.installments.map((i) => (
              <tr key={i.id}>
                <td className={cell}>{formatDate(i.dueDate)}</td>
                <td className={cell}>{m(i.amount)}</td>
                <td className={cell}>{tStatus(i.status)}</td>
                <td className={cell}>{i.status === 'CANCELLED' ? '—' : m(i.remainingAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {payments.length > 0 && (
        <table className="w-full text-sm">
          <caption className="pb-1 text-start font-semibold">{t('payments')}</caption>
          <thead>
            <tr>{['date', 'method', 'reference', 'amount'].map((k) => <th key={k} className={cell}>{t(k)}</th>)}</tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id}>
                <td className={cell}>{formatDate(p.paidAt)}</td>
                <td className={cell}>{tPayments(`methods.${p.method}`)}</td>
                <td className={cell}>{p.referenceNumber ?? '—'}</td>
                <td className={cell}>{m(p.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Sheet>
  )
}
