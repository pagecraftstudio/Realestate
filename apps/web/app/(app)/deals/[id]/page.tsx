import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { DealDetailClient } from './deal-detail-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('deals')
  return { title: t('detailTitle') }
}

export default function DealDetailPage({ params }: { params: { id: string } }) {
  return <DealDetailClient dealId={params.id} />
}
