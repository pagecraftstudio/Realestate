import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { InstallmentsClient } from './installments-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('installments') }
}

export default function InstallmentsPage() {
  return <InstallmentsClient />
}
