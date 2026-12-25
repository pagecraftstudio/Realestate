import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { DealsClient } from './deals-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('deals') }
}

export default function DealsPage() {
  return <DealsClient />
}
