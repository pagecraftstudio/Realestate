import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { ReportsClient } from './reports-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('reports') }
}

export default function ReportsPage() {
  return <ReportsClient />
}
