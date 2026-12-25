import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminModerationQueueView } from '@/components/modules/superadmin/admin-moderation-queue-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('moderation') }
}

export default function AdminModerationQueuePage() {
  return <AdminModerationQueueView />
}
