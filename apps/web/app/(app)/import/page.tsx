import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import ImportClient from './import-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('importData') }
}

export default function ImportPage() {
  return <ImportClient />
}
