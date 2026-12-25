import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminTrustedOrgsView } from '@/components/modules/superadmin/admin-trusted-orgs-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('trustedOrganizations') }
}

export default function AdminTrustedOrgsPage() {
  return <AdminTrustedOrgsView />
}
