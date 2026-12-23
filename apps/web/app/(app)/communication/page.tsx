import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { CommunicationClient } from './communication-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('communication') }
}

export default function CommunicationPage() {
  return <CommunicationClient />
}
