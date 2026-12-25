import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminSubscriptionsView } from '@/components/modules/superadmin/admin-subscriptions-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('subscriptions') }
}

export default function AdminSubscriptionsPage() {
  return <AdminSubscriptionsView />
}
