import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminSupportView } from '@/components/modules/superadmin/admin-support-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('support') }
}

export default function AdminSupportPage() {
  return <AdminSupportView />
}
