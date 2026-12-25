import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { CustomerPortalClient } from '@/components/modules/customer/customer-portal-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('customerPortal')
  return { title: t('title') }
}

export default function AccountPage() {
  return <CustomerPortalClient />
}
