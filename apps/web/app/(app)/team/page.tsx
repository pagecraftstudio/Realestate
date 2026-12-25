import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { TeamClient } from './team-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('team') }
}

export default function TeamPage() {
  return <TeamClient />
}
