'use client'

import { useTranslations } from 'next-intl'
import { PageHeader } from '@/components/shared/page-header'
import { CommissionsTable } from '@/components/modules/commissions/commissions-table'

export function CommissionsClient() {
  const t = useTranslations('commissions')

  return (
    <div>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <CommissionsTable />
    </div>
  )
}
