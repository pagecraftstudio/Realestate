import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { LiveModeration } from '@/components/modules/superadmin/live-moderation'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('moderation') }
}

export default function AdminModerationQueuePage() {
  return <LiveModeration />
}
