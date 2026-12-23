import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { LeadsClient } from './leads-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('leads') }
}

export default function LeadsPage() {
  return <LeadsClient />
}
