'use client'

import { useTranslations } from 'next-intl'
import { PageHeader } from '@/components/shared/page-header'
import { CollectionsSummary } from '@/components/modules/installments/collections-summary'
import { InstallmentsTable } from '@/components/modules/installments/installments-table'

export function InstallmentsClient() {
  const t = useTranslations('installments')

  return (
    <div>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <CollectionsSummary />
      <InstallmentsTable />
    </div>
  )
}
