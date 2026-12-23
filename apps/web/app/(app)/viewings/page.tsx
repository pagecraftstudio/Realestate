import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import ViewingsClient from './viewings-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('viewings') }
}

export default function ViewingsPage() { return <ViewingsClient /> }
