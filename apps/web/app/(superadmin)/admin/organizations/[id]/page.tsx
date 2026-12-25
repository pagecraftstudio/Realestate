import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminOrganizationDetailView } from '@/components/modules/superadmin/admin-organization-detail-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.organizations')
  return { title: t('detailTitle') }
}

export default function AdminOrganizationDetailPage({
  params,
}: {
  params: { id: string }
}) {
  return <AdminOrganizationDetailView id={params.id} />
}
