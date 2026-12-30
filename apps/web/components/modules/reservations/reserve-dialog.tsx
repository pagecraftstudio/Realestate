'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SearchableSelect } from '@/components/shared/searchable-select'
import { useCustomers } from '@/lib/hooks/use-customers'
import { useCreateReservation } from '@/lib/hooks/use-reservations'
import { useAuthStore } from '@/stores/auth.store'

const FIELD = 'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const LABEL = 'block space-y-1 text-xs font-medium text-muted-foreground'

/** yyyy-mm-dd in the user's own timezone, `days` from today. */
const dayFromNow = (days: number) => {
  const d = new Date(Date.now() + days * 86_400_000)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

export function ReserveDialog({ unitId, open, onOpenChange }: { unitId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations('reservations')
  const tCommon = useTranslations('common')
  const user = useAuthStore((s) => s.user)
  const rules = user?.reservationRules
  // The server enforces these; here they only guide an agent. Managers may go outside them.
  const agent = user?.role === 'SALES_AGENT'
  const { data: customers, isLoading } = useCustomers({ limit: 100 })
  const create = useCreateReservation()
  const [customerId, setCustomerId] = useState('')
  const [amount, setAmount] = useState('')
  const [until, setUntil] = useState('')

  useEffect(() => {
    if (!open) return
    setCustomerId('')
    setAmount('')
    setUntil(rules?.holdDays ? dayFromNow(rules.holdDays) : '')
    create.reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const serverError = (create.error as { response?: { data?: { message?: string; error?: string } } } | null)?.response?.data

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('reserve')}</DialogTitle>
        </DialogHeader>
        <form
          className="mt-4 space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!customerId) return
            create.mutate({
              unitId,
              customerId,
              ...(amount ? { reservationAmount: Number(amount) } : {}),
              ...(until ? { expiresAt: new Date(`${until}T23:59:59`).toISOString() } : {}),
            }, { onSuccess: () => onOpenChange(false) })
          }}
        >
          {create.isError && <Alert tone="destructive">{serverError?.message ?? serverError?.error ?? t('reserveFailed')}</Alert>}
          {agent && rules?.agentNeedsApproval && <Alert tone="info">{t('needsApproval')}</Alert>}

          <div>
            <span className={LABEL}>{t('customer')} *</span>
            <SearchableSelect
              options={(customers?.data ?? []).map((c) => ({ value: c.id, label: c.fullName, subtitle: c.phone ?? undefined }))}
              value={customerId}
              onChange={setCustomerId}
              placeholder={t('selectCustomer')}
              searchPlaceholder={tCommon('searchOptions')}
              emptyLabel={tCommon('noMatches')}
              loading={isLoading}
              loadingLabel={tCommon('loading')}
            />
          </div>

          <label className={LABEL}>
            <span>{t('deposit')}{agent && rules?.minDeposit ? ' *' : ''}</span>
            <input
              type="number"
              dir="ltr"
              step="any"
              min={agent && rules?.minDeposit ? rules.minDeposit : 1}
              required={agent && !!rules?.minDeposit}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={FIELD}
            />
          </label>

          <label className={LABEL}>
            <span>{t('holdUntil')}</span>
            <input
              type="date"
              dir="ltr"
              min={dayFromNow(0)}
              max={agent && rules?.holdDays ? dayFromNow(rules.holdDays) : undefined}
              value={until}
              onChange={(e) => setUntil(e.target.value)}
              className={FIELD}
            />
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{tCommon('cancel')}</Button>
            <Button type="submit" disabled={!customerId} loading={create.isPending}>{t('reserve')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
