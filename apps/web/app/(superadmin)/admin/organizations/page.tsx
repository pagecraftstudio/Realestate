import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminOrganizationsView } from '@/components/modules/superadmin/admin-organizations-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('organizations') }
}

export default function AdminOrganizationsPage() {
  return <AdminOrganizationsView />
}
