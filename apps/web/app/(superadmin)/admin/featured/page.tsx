import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminFeaturedView } from '@/components/modules/superadmin/admin-featured-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('featured') }
}

export default function AdminFeaturedPage() {
  return <AdminFeaturedView />
}
