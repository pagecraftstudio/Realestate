import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminSettingsView } from '@/components/modules/superadmin/admin-settings-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('settings') }
}

export default function AdminSettingsPage() {
  return <AdminSettingsView />
}
