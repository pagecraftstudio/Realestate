import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminOverviewView } from '@/components/modules/superadmin/admin-overview-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('overview') }
}

export default function AdminOverviewPage() {
  return <AdminOverviewView />
}
