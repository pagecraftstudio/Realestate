import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import UnitsPageClient from './units-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('units') }
}

export default function UnitsPage() {
  return <UnitsPageClient />
}
