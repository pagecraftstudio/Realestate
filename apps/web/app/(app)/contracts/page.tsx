import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { ContractsClient } from './contracts-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('contracts') }
}

export default function ContractsPage() {
  return <ContractsClient />
}
