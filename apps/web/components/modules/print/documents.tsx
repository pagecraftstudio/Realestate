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
        [t('customer'), p.payer ?? p.deal?.customer.fullName ?? '—'],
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

type ReservationForm = {
  status: string
  awaitingApproval: boolean
  reservationDate: string
  expiresAt: string | null
  reservationAmount: string | null
  customer: { fullName: string; phone: string | null; email: string | null; nationality: string | null; idNumber: string | null; address: string | null; city: string | null }
  unit: {
    unitNumber: string; unitType: string; price: string; area: string | null; builtUpArea: string | null
    project: { name: string }; building: { name: string } | null; floor: { floorNumber: number; label: string | null } | null
  }
  company: { name: string; address: string | null; phone: string | null; currency: string }
  terms: string
}

const UNIT_TYPES: Record<string, string> = {
  APARTMENT: 'شقة — Apartment', VILLA: 'فيلا — Villa', TOWNHOUSE: 'تاون هاوس — Townhouse', DUPLEX: 'دوبلكس — Duplex',
  PENTHOUSE: 'بنتهاوس — Penthouse', STUDIO: 'ستوديو — Studio', OFFICE: 'مكتب — Office', SHOP: 'محل — Shop',
  WAREHOUSE: 'مخزن — Warehouse', LAND_PLOT: 'أرض — Land', OTHER: 'أخرى — Other',
}

/** Signed on paper, so every label is in both languages whatever the screen language is. */
function FormSection({ en, ar, rows }: { en: string; ar: string; rows: [string, string, React.ReactNode?][] }) {
  return (
    <table className="w-full table-fixed border-collapse text-sm">
      <thead>
        <tr className="bg-black/5 font-semibold" dir="ltr">
          <th className="border border-black/40 px-2 py-1 text-left">{en}</th>
          <th className="border border-black/40 px-2 py-1" />
          <th className="border border-black/40 px-2 py-1 text-right" dir="rtl">{ar}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([enLabel, arLabel, value]) => (
          <tr key={enLabel} dir="ltr">
            <td className="border border-black/40 px-2 py-1.5">{enLabel}</td>
            <td className="border border-black/40 px-2 py-1.5 text-center font-medium [overflow-wrap:anywhere]" dir="auto">{value}</td>
            <td className="border border-black/40 px-2 py-1.5 text-right" dir="rtl">{arLabel}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function ReservationFormSheet({ reservationId }: { reservationId: string }) {
  const t = useTranslations('payments.doc')
  const { formatDate } = useFormatters()
  const money = useMoney()
  const { data: r, isLoading, isError, refetch } = useQuery({
    queryKey: ['reservations', reservationId, 'form'],
    queryFn: async () => (await api.get<ReservationForm>(`/api/v1/reservations/${reservationId}`)).data,
  })

  if (isLoading) return <Skeleton className="m-6 h-64" />
  if (isError || !r) return <LoadErrorBanner onRetry={() => void refetch()} />

  const { customer: c, unit: u, company } = r
  const sqm = (v: string | null) => (v ? `${Number(v)} m²` : undefined)

  return (
    <Sheet title="استمارة حجز وحدة — Unit Reservation Form">
      {(r.status === 'CANCELLED' || r.status === 'EXPIRED') && <p className="border-2 border-black p-3 text-center font-semibold" dir="rtl">هذا الحجز غير سارٍ — This reservation is no longer valid</p>}
      {r.status === 'ACTIVE' && r.awaitingApproval && <p className="border-2 border-black p-3 text-center font-semibold" dir="rtl">في انتظار الموافقة — Awaiting approval</p>}
      {(company.address || company.phone) && <p className="text-xs" dir="auto">{[company.address, company.phone].filter(Boolean).join(' · ')}</p>}

      <FormSection en="Client details" ar="بيانات العميل (الحاجز)" rows={[
        ['Date', 'التاريخ', formatDate(r.reservationDate)],
        ['Client name', 'اسم العميل', c.fullName],
        ['National ID / Passport', 'الرقم القومي / جواز السفر', c.idNumber],
        ['Mobile', 'تليفون محمول', c.phone && <span dir="ltr">{c.phone}</span>],
        ['Email', 'البريد الإلكتروني', c.email],
        ['Nationality', 'الجنسية', c.nationality],
        ['Address (as on ID)', 'العنوان وفقًا للبطاقة', [c.address, c.city].filter(Boolean).join('، ')],
        ['Other correspondence address', 'عنوان آخر للمراسلات'],
      ]} />

      <FormSection en="Unit" ar="بيانات الوحدة" rows={[
        ['Project', 'المشروع', u.project.name],
        ['Unit number', 'رقم الوحدة', u.unitNumber],
        ['Unit type', 'نوع الوحدة', UNIT_TYPES[u.unitType] ?? u.unitType],
        ['Building', 'المبنى', u.building?.name],
        ['Floor', 'الدور', u.floor && (u.floor.label ?? u.floor.floorNumber)],
        ['Area', 'المساحة', sqm(u.area)],
        ['Built-up area', 'مساحة المباني', sqm(u.builtUpArea)],
      ]} />

      <FormSection en="Price and payment" ar="السعر والسداد" rows={[
        ['Unit price', 'سعر الوحدة', money(u.price, company.currency)],
        ['Reservation deposit', 'مبلغ الحجز', r.reservationAmount && money(r.reservationAmount, company.currency)],
        ['Reservation valid until', 'الحجز سارٍ حتى', r.expiresAt && formatDate(r.expiresAt)],
        ['Payment method', 'طريقة السداد'],
      ]} />

      <section className="break-inside-avoid space-y-2 text-sm">
        <h2 className="font-semibold" dir="rtl">الشروط — Terms</h2>
        {r.terms
          ? <p className="whitespace-pre-wrap" dir="auto">{r.terms}</p>
          : [1, 2, 3, 4].map((n) => <div key={n} className="h-6 border-b border-black/30" />)}
      </section>

      <div className="grid break-inside-avoid grid-cols-2 gap-8 pt-10 text-sm" dir="rtl">
        <p>توقيع العميل — Client<br /><br />______________________</p>
        <p>توقيع الشركة — Company<br /><br />______________________</p>
      </div>
      <p className="text-center text-xs text-black/50 print:hidden">{t('checkBeforeSigning')}</p>
    </Sheet>
  )
}
