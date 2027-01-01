import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { MaintenanceClient } from './maintenance-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('maintenance') }
}

export default function MaintenancePage() {
  return <MaintenanceClient />
}
