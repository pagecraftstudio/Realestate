import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PipelineClient } from './pipeline-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('pipeline') }
}

export default function PipelinePage() {
  return <PipelineClient />
}
