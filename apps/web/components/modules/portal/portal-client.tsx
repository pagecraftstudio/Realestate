'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { LanguageSwitcher } from '@/components/shared/language-switcher'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useFormatters } from '@/lib/hooks/use-formatters'

type Money = string
interface Deal {
  dealNumber: string; status: string; unit: string
  price: Money; downPayment: Money | null; paid: Money; refunded: Money; remaining: Money
  nextDue: { dueDate: string; amount: Money } | null
  installments: { dueDate: string; amount: Money; remainingAmount: Money; status: string }[]
  payments: { receipt: string; amount: Money; method: string; referenceNumber: string | null; paidAt: string }[]
  documents: { id: string; name: string }[]
  canRequest: boolean
  charges: { name: string; amount: Money; dueDate: string; paidAt: string | null }[]
  requests: { description: string; status: string; reply: string | null; visitOn: string | null; createdAt: string }[]
}
interface Statement { customer: string; company: { name: string; phone: string | null; currency: string }; deals: Deal[] }

/** Plain fetch on purpose: the staff API client signs out and redirects, and a buyer has no session. */
async function call<T>(path: '/api/v1/portal/open' | '/api/v1/portal/document' | '/api/v1/portal/request', body: object): Promise<T> {
  const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(String(res.status))
  return res.json() as Promise<T>
}

export function PortalClient() {
  const t = useTranslations('customerPortal.buyer')
  const [token, setToken] = useState<string | null>(null)
  const [digits, setDigits] = useState('')
  const [data, setData] = useState<Statement | null>(null)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  // The token sits after # so it is never sent to the server in the address.
  useEffect(() => setToken(window.location.hash.slice(1)), [])

  const explain = (error: unknown) => {
    const code = (error as Error).message
    setProblem(t(code === '403' ? 'wrong' : code === '404' ? 'invalid' : code === '429' ? 'wait' : 'failed'))
  }

  async function open(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setProblem('')
    try { setData(await call<Statement>('/api/v1/portal/open', { token, digits })) } catch (error) { explain(error) }
    setBusy(false)
  }

  async function openFile(documentId: string) {
    // Opened before the request so phone browsers do not block it as a pop-up.
    const tab = window.open('', '_blank')
    try {
      const { url } = await call<{ url: string }>('/api/v1/portal/document', { token, digits, documentId })
      if (tab) { tab.opener = null; tab.location.href = url } else window.location.href = url
    } catch (error) { tab?.close(); explain(error) }
  }

  async function sendRequest(dealNumber: string, description: string) {
    setProblem('')
    try {
      await call('/api/v1/portal/request', { token, digits, dealNumber, description })
      setData(await call<Statement>('/api/v1/portal/open', { token, digits }))
      return true
    } catch (error) { explain(error); return false }
  }

  if (token === null) return null

  return (
    <main className="mx-auto min-h-screen max-w-2xl space-y-5 p-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-foreground">{data ? data.company.name : t('title')}</h1>
        <LanguageSwitcher className="print:hidden" />
      </header>

      {problem && <Alert tone="destructive">{problem}</Alert>}

      {!token ? (
        <Alert tone="destructive">{t('invalid')}</Alert>
      ) : !data ? (
        <form onSubmit={open} className="space-y-4 rounded-lg border border-border bg-card p-5">
          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <span className="block">{t('digits')}</span>
            <input dir="ltr" autoComplete="off" required minLength={6} maxLength={40} value={digits} onChange={(e) => setDigits(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-center text-lg tracking-widest text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <span className="block text-xs font-normal text-muted-foreground">{t('digitsHint')}</span>
          </label>
          <Button type="submit" loading={busy}>{t('show')}</Button>
        </form>
      ) : (
        <Deals data={data} onFile={openFile} onRequest={sendRequest} />
      )}
    </main>
  )
}

type Send = (dealNumber: string, description: string) => Promise<boolean>

function Deals({ data, onFile, onRequest }: { data: Statement; onFile: (id: string) => void; onRequest: Send }) {
  const t = useTranslations('customerPortal.buyer')
  const tDoc = useTranslations('payments.doc')
  const tMethods = useTranslations('payments.methods')
  const tStatus = useTranslations('installments.statuses')
  const { formatMoney, formatDate } = useFormatters()
  const money = (v: Money) => formatMoney(v, data.company.currency, { maximumFractionDigits: 2 })
  const cell = 'border-b border-border py-2 pe-2 text-start tabular-nums last:pe-0 last:text-end'

  return (
    <>
      <p className="text-sm text-muted-foreground">{data.customer}</p>
      {!data.deals.length && <p className="text-sm text-muted-foreground">{t('none')}</p>}
      {data.deals.map((d) => (
        <section key={d.dealNumber} className="space-y-4 rounded-lg border border-border bg-card p-4">
          <div>
            <h2 className="font-semibold text-foreground">{d.unit}</h2>
            <p className="text-xs text-muted-foreground" dir="ltr">{d.dealNumber}</p>
          </div>
          {d.status === 'CANCELLED' && <Alert tone="destructive">{t('cancelled')}</Alert>}
          {d.nextDue && d.status !== 'CANCELLED' && (
            <div className="rounded-md bg-muted p-3">
              <p className="text-xs text-muted-foreground">{t('nextDue')} · {formatDate(d.nextDue.dueDate)}</p>
              <p className="text-xl font-semibold tabular-nums text-foreground">{money(d.nextDue.amount)}</p>
            </div>
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {([['price', d.price], ['paid', d.paid], ...(Number(d.refunded) ? [['refunded', d.refunded]] : []), ['remaining', d.remaining]] as [string, Money][]).map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-muted-foreground">{tDoc(key)}</dt>
                <dd className="text-end font-medium tabular-nums text-foreground">{money(value)}</dd>
              </div>
            ))}
          </dl>
          {d.installments.length > 0 && (
            <table className="w-full text-sm text-foreground">
              <caption className="pb-1 text-start font-semibold">{tDoc('schedule')}</caption>
              <tbody>
                {d.installments.map((i, n) => (
                  <tr key={n}>
                    <td className={cell}>{formatDate(i.dueDate)}</td>
                    <td className={cell}>{money(i.amount)}</td>
                    <td className={cell}>{tStatus(i.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {d.payments.length > 0 && (
            <table className="w-full text-sm text-foreground">
              <caption className="pb-1 text-start font-semibold">{tDoc('payments')}</caption>
              <tbody>
                {d.payments.map((p) => (
                  <tr key={p.receipt}>
                    <td className={cell}>{formatDate(p.paidAt)}<span className="block text-xs text-muted-foreground" dir="ltr">{p.receipt}</span></td>
                    <td className={cell}>{tMethods(p.method)}{p.referenceNumber && <span className="block text-xs text-muted-foreground">{p.referenceNumber}</span>}</td>
                    <td className={cell}>{money(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {d.documents.length > 0 && (
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">{t('documents')}</h3>
              {d.documents.map((f) => (
                <button key={f.id} type="button" onClick={() => onFile(f.id)} className="block min-h-8 break-all text-start text-sm font-medium text-primary underline-offset-4 hover:underline">{f.name}</button>
              ))}
            </div>
          )}
          {d.charges.length > 0 && (
            <table className="w-full text-sm text-foreground">
              <caption className="pb-1 text-start font-semibold">{t('charges')}</caption>
              <tbody>
                {d.charges.map((c, n) => (
                  <tr key={n}>
                    <td className={cell}><bdi>{c.name}</bdi><span className="block text-xs text-muted-foreground">{formatDate(c.dueDate)}</span></td>
                    <td className={cell}>{c.paidAt ? t('chargePaid') : t('chargeDue')}</td>
                    <td className={cell}>{money(c.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {(d.canRequest || d.requests.length > 0) && <Repairs deal={d} onRequest={onRequest} />}
        </section>
      ))}
      <Button type="button" variant="outline" className="print:hidden" onClick={() => window.print()}>{tDoc('print')}</Button>
    </>
  )
}

function Repairs({ deal, onRequest }: { deal: Deal; onRequest: Send }) {
  const t = useTranslations('customerPortal.buyer.repairs')
  const { formatDate } = useFormatters()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <div className="space-y-2 text-sm print:hidden">
      <h3 className="font-semibold text-foreground">{t('title')}</h3>
      {deal.requests.map((r, n) => (
        <div key={n} className="border-t border-border pt-2">
          <p className="whitespace-pre-wrap text-foreground" dir="auto">{r.description}</p>
          <p className="text-xs text-muted-foreground">{formatDate(r.createdAt)} · {t(`statuses.${r.status}`)}{r.visitOn && ` · ${t('visit', { date: formatDate(r.visitOn) })}`}</p>
          {r.reply && <p className="rounded-md bg-muted p-2 text-foreground" dir="auto">{r.reply}</p>}
        </div>
      ))}
      {deal.canRequest && (
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            if (await onRequest(deal.dealNumber, text)) setText('')
            setBusy(false)
          }}
        >
          <textarea required minLength={5} maxLength={1000} rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label={t('describe')} placeholder={t('describe')} className="w-full rounded-md border border-input bg-background px-3 py-2 text-foreground" />
          <Button type="submit" loading={busy}>{t('send')}</Button>
        </form>
      )}
    </div>
  )
}
