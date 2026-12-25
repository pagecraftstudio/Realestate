import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import ProjectDetailClient from './project-detail-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('projects')
  return { title: t('detailTitle') }
}

export default function ProjectDetailPage({ params }: { params: { id: string } }) {
  return <ProjectDetailClient id={params.id} />
}
