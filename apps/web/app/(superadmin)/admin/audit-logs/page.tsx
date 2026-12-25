import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AdminAuditLogsView } from '@/components/modules/superadmin/admin-audit-logs-view'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('superadmin.nav')
  return { title: t('auditLogs') }
}

export default function AdminAuditLogsPage() {
  return <AdminAuditLogsView />
}
