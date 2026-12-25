'use client'

import { useTranslations } from 'next-intl'
import { ReservationsList } from '@/components/modules/reservations/reservations-list'
import { PageHeader } from '@/components/shared/page-header'

export default function ReservationsClient() {
  const t = useTranslations('reservations')

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title={t('title')} />
      <ReservationsList />
    </div>
  )
}
