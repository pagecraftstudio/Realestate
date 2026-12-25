import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import ReservationsClient from './reservations-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('reservations') }
}

export default function ReservationsPage() {
  return <ReservationsClient />
}
