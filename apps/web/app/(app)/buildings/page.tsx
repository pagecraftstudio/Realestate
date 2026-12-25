import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { BuildingsClient } from './buildings-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('buildings') }
}

export default function BuildingsPage() {
  return <BuildingsClient />
}
