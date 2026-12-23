import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { CustomerDetailClient } from './customer-detail-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('customers')
  return { title: t('detailTitle') }
}

export default function CustomerDetailPage({ params }: { params: { id: string } }) {
  return <CustomerDetailClient id={params.id} />
}
