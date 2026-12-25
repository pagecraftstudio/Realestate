import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { CommissionsClient } from './commissions-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('commissions') }
}

export default function CommissionsPage() {
  return <CommissionsClient />
}
