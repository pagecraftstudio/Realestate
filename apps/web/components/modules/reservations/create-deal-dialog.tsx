'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useCreateDeal } from '@/lib/hooks/use-deals'
import { useTeamMembers } from '@/lib/hooks/use-team'
import { useAuthStore } from '@/stores/auth.store'
import type { Reservation } from '@/lib/types-20b'

const FIELD = 'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const LABEL = 'block space-y-1 text-xs font-medium text-muted-foreground'

export function CreateDealDialog({ reservation, onClose }: { reservation: Reservation | null; onClose: () => void }) {
  return (
    <Dialog open={!!reservation} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-w-md">
        {reservation && <DealForm reservation={reservation} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function DealForm({ reservation, onClose }: { reservation: Reservation; onClose: () => void }) {
  const t = useTranslations('reservations')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  // A manager is only asked for when the company pays managers a share.
  const paysManager = (user?.commissionRules?.managerRate ?? 0) > 0
  const { data: managers } = useTeamMembers({ role: 'SALES_MANAGER', status: 'ACTIVE', limit: 100 })
  const create = useCreateDeal()
  const [price, setPrice] = useState(String(Number(reservation.unit.price) || ''))
  const [discount, setDiscount] = useState('')
  const [managerId, setManagerId] = useState('')

  useEffect(() => {
    if (user?.role === 'SALES_MANAGER') setManagerId(user.id)
  }, [user])

  const serverError = (create.error as { response?: { data?: { message?: string; error?: string } } } | null)?.response?.data

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('createDeal')}</DialogTitle>
      </DialogHeader>
      <p className="mt-2 text-sm text-muted-foreground">
        {reservation.customer.fullName} · {t('unitLine', { unit: reservation.unit.unitNumber, project: reservation.unit.project.name })}
      </p>
      <form
        className="mt-4 space-y-3.5"
        onSubmit={(e) => {
          e.preventDefault()
          create.mutate({
            reservationId: reservation.id,
            unitId: reservation.unitId,
            customerId: reservation.customerId,
            salePrice: Number(price),
            discount: Number(discount || 0),
            ...(paysManager && managerId ? { managerId } : {}),
          }, { onSuccess: (deal) => { onClose(); router.push(`/deals/${deal.id}`) } })
        }}
      >
        {create.isError && <Alert tone="destructive">{serverError?.message ?? serverError?.error ?? t('dealFailed')}</Alert>}
        <label className={LABEL}>
          <span>{t('salePrice')} *</span>
          <input type="number" dir="ltr" step="any" min={1} required value={price} onChange={(e) => setPrice(e.target.value)} className={FIELD} />
        </label>
        <label className={LABEL}>
          <span>{t('discount')}</span>
          <input type="number" dir="ltr" step="any" min={0} value={discount} onChange={(e) => setDiscount(e.target.value)} className={FIELD} />
        </label>
        {paysManager && (
          <label className={LABEL}>
            <span>{t('manager')}</span>
            <select value={managerId} onChange={(e) => setManagerId(e.target.value)} className={FIELD}>
              <option value="">{t('noManager')}</option>
              {(managers?.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>{[m.profile?.firstName, m.profile?.lastName].filter(Boolean).join(' ') || m.email}</option>
              ))}
            </select>
          </label>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
          <Button type="submit" loading={create.isPending}>{t('createDeal')}</Button>
        </DialogFooter>
      </form>
    </>
  )
}
