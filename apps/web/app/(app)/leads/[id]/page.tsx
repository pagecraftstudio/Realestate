import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { LeadDetailClient } from './lead-detail-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('leads')
  return { title: t('detailTitle') }
}

export default function LeadDetailPage({ params }: { params: { id: string } }) {
  return <LeadDetailClient id={params.id} />
}
