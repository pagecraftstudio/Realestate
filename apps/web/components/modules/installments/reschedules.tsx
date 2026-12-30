'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useCan } from '@/lib/hooks/use-can'
import { useDecideReschedule, useRequestReschedule, useReschedules } from '@/lib/hooks/use-reschedules'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { Installment } from '@/lib/types-20c'
import { useAuthStore } from '@/stores/auth.store'

const FIELD = 'h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const serverMessage = (error: unknown) => (error as { response?: { data?: { message?: string; error?: string } } } | null)?.response?.data

/** Requests waiting for approval: one deal's, or every deal's. */
export function PendingReschedules({ dealId }: { dealId?: string }) {
  const t = useTranslations('installments.reschedule')
  const { formatAmount, formatDate } = useFormatters()
  const { can } = useCan()
  const allowed = can('installments', 'update')
  const user = useAuthStore((s) => s.user)
  const { data } = useReschedules(dealId, allowed)
  const decide = useDecideReschedule()

  if (!allowed || !data?.length) return null

  // Mirrors decideReschedule on the server, which is what enforces it.
  const owner = user?.role === 'COMPANY_ADMIN' || user?.role === 'SUPER_ADMIN'
  const roles = user?.collectionRules?.rescheduleApproverRoles
  const approver = !roles?.length || roles.includes(user?.role ?? '')
  const error = serverMessage(decide.error)

  return (
    <section className="space-y-3 rounded-lg border border-warning/40 bg-card p-4" aria-label={t('pending')}>
      <h3 className="text-sm font-semibold text-foreground">{t('pending')}</h3>
      {decide.isError && <Alert tone="destructive">{error?.message ?? error?.error ?? t('failed')}</Alert>}
      {data.map((r) => {
        const own = r.requestedById === user?.id
        const mayApprove = owner || (!own && approver)
        return (
          <div key={r.id} className="space-y-2 border-t border-border pt-3 text-sm">
            {!dealId && (
              <Link href={`/deals/${r.dealId}`} className="font-medium text-primary underline-offset-4 hover:underline">
                {r.deal.customer.fullName} · <span dir="ltr">{r.deal.dealNumber}</span>
              </Link>
            )}
            <p className="text-muted-foreground">{r.reason}</p>
            <ul className="space-y-1 tabular-nums text-foreground">
              {r.changes.map((c) => (
                <li key={c.installmentId}>
                  {formatDate(c.oldDueDate)} · {formatAmount(c.oldAmount)}
                  <span className="mx-2 text-muted-foreground">{t('becomes')}</span>
                  {formatDate(c.dueDate)} · {formatAmount(c.amount)}
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              {mayApprove && (
                <Button type="button" size="sm" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, approve: true })}>{t('approve')}</Button>
              )}
              {(mayApprove || own) && (
                <Button type="button" size="sm" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, approve: false })}>{t('reject')}</Button>
              )}
              {!mayApprove && <span className="self-center text-xs text-muted-foreground">{t('waiting')}</span>}
            </div>
          </div>
        )
      })}
    </section>
  )
}

export function RescheduleButton({ dealId, installments }: { dealId: string; installments: Installment[] }) {
  const t = useTranslations('installments.reschedule')
  const { can } = useCan()
  const [open, setOpen] = useState(false)
  const unpaid = installments.filter((i) => i.status !== 'PAID' && i.status !== 'CANCELLED')
  const { data: pending } = useReschedules(dealId, can('installments', 'update'))

  if (!can('installments', 'update') || !unpaid.length || pending?.length) return null

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>{t('title')}</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          {open && <RescheduleForm dealId={dealId} unpaid={unpaid} onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

function RescheduleForm({ dealId, unpaid, onClose }: { dealId: string; unpaid: Installment[]; onClose: () => void }) {
  const t = useTranslations('installments.reschedule')
  const tCommon = useTranslations('common')
  const { formatAmount } = useFormatters()
  const request = useRequestReschedule()
  const [rows, setRows] = useState(() => unpaid.map((i) => ({ installmentId: i.id, date: i.dueDate.slice(0, 10), amount: String(Number(i.amount)) })))
  const [reason, setReason] = useState('')

  // In piasters, so decimals add up exactly.
  const cents = (v: string | number) => Math.round(Number(v) * 100)
  const difference = rows.reduce((sum, r, n) => sum + cents(r.amount) - cents(unpaid[n]!.amount), 0) / 100
  const changed = rows.some((r, n) => r.date !== unpaid[n]!.dueDate.slice(0, 10) || cents(r.amount) !== cents(unpaid[n]!.amount))
  const edit = (n: number, patch: Partial<(typeof rows)[number]>) => setRows(rows.map((r, i) => (i === n ? { ...r, ...patch } : r)))
  const error = serverMessage(request.error)

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('title')}</DialogTitle>
      </DialogHeader>
      <p className="mt-2 text-sm text-muted-foreground">{t('hint')}</p>
      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          request.mutate({
            dealId,
            reason,
            changes: rows.map((r, n) => ({
              installmentId: r.installmentId,
              dueDate: r.date === unpaid[n]!.dueDate.slice(0, 10) ? unpaid[n]!.dueDate : new Date(`${r.date}T12:00:00Z`).toISOString(),
              amount: Number(r.amount),
            })),
          }, { onSuccess: onClose })
        }}
      >
        {request.isError && <Alert tone="destructive">{error?.message ?? error?.error ?? t('failed')}</Alert>}
        {rows.map((r, n) => (
          <div key={r.installmentId} className="grid grid-cols-[1.5rem_1fr_1fr] items-center gap-2">
            <span className="text-xs tabular-nums text-muted-foreground">{unpaid[n]!.installmentNumber}</span>
            <input type="date" dir="ltr" required aria-label={t('dateFor', { n: unpaid[n]!.installmentNumber })} value={r.date} onChange={(e) => edit(n, { date: e.target.value })} className={FIELD} />
            <input type="number" dir="ltr" required step="0.01" min="0.01" aria-label={t('amountFor', { n: unpaid[n]!.installmentNumber })} value={r.amount} onChange={(e) => edit(n, { amount: e.target.value })} className={FIELD} />
          </div>
        ))}
        <p role="status" className={difference ? 'text-sm font-medium text-destructive' : 'text-sm text-muted-foreground'}>
          {difference ? t('difference', { amount: formatAmount(difference, { maximumFractionDigits: 2 }) }) : t('balanced')}
        </p>
        <label className="block space-y-1 text-xs font-medium text-muted-foreground">
          <span>{t('reason')} *</span>
          <textarea required minLength={3} maxLength={500} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
          <Button type="submit" disabled={!changed || !!difference || reason.trim().length < 3} loading={request.isPending}>{t('send')}</Button>
        </DialogFooter>
      </form>
    </>
  )
}
