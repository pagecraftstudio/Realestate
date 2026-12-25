import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminModerationReviewView } from '@/components/modules/superadmin/admin-moderation-review-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.moderation')
  return { title: t('reviewTitle') }
}

export default function AdminModerationReviewPage({
  params,
}: {
  params: { listingId: string }
}) {
  return <AdminModerationReviewView listingId={params.listingId} />
}
