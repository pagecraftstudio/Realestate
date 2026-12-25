import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import UnitDetailClient from './unit-detail-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('units')
  return { title: t('detailTitle') }
}

export default function UnitDetailPage({ params }: { params: { id: string } }) {
  return <UnitDetailClient id={params.id} />
}
