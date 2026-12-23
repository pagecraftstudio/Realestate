import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { CustomersClient } from './customers-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('customers') }
}

export default function CustomersPage() {
  return <CustomersClient />
}
