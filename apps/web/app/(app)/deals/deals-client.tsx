'use client'

import { useTranslations } from 'next-intl'
import { DealsTable } from '@/components/modules/deals/deals-table'
import { PageHeader } from '@/components/shared/page-header'

export function DealsClient() {
  const t = useTranslations('deals')

  return (
    <div className="space-y-5">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <DealsTable />
    </div>
  )
}
