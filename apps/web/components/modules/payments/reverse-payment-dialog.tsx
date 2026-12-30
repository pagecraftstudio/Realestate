'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useReversePayment } from '@/lib/hooks/use-payments'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { Payment } from '@/lib/types-20c'

export function ReversePaymentDialog({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  return (
    <Dialog open={!!payment} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-w-md">
        {payment && <ReverseForm payment={payment} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function ReverseForm({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const t = useTranslations('payments')
  const tCommon = useTranslations('common')
  const { formatMoney } = useFormatters()
  const reverse = useReversePayment()
  const [reason, setReason] = useState('')

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('reverseTitle')}</DialogTitle>
      </DialogHeader>
      <p className="mt-2 text-sm text-muted-foreground">
        {payment.deal?.customer.fullName} · {formatMoney(payment.amount, payment.currency, { maximumFractionDigits: 2 })}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{t('reverseHint')}</p>
      <form
        className="mt-4 space-y-3.5"
        onSubmit={(e) => {
          e.preventDefault()
          reverse.mutate({ id: payment.id, reason }, { onSuccess: onClose })
        }}
      >
        {reverse.isError && <Alert tone="destructive">{t('reverseFailed')}</Alert>}
        <label className="block space-y-1 text-xs font-medium text-muted-foreground">
          <span>{t('reverseReason')} *</span>
          <textarea
            required
            minLength={3}
            maxLength={500}
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
          <Button type="submit" variant="destructive" disabled={reason.trim().length < 3} loading={reverse.isPending}>{t('reverse')}</Button>
        </DialogFooter>
      </form>
    </>
  )
}
