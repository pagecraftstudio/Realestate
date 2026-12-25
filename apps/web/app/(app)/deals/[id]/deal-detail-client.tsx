'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { CreditCard } from 'lucide-react'
import { DealDetailPanel } from '@/components/modules/deals/deal-detail-panel'
import { RecordPaymentDialog } from '@/components/modules/payments/record-payment-dialog'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { useDeal } from '@/lib/hooks/use-deals'

interface Props {
  dealId: string
}

export function DealDetailClient({ dealId }: Props) {
  const t = useTranslations('deals')
  const tPayments = useTranslations('payments')
  const { data: deal } = useDeal(dealId)
  const [showPay, setShowPay] = useState(false)

  const title = deal ? t('dealTitle', { name: deal.customer.fullName }) : t('deal')

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={
          deal
            ? t('unitLine', { unit: deal.unit.unitNumber, project: deal.unit.project.name })
            : undefined
        }
        breadcrumbs={[
          { label: t('title'), href: '/deals' },
          { label: title },
        ]}
        actions={
          <Button type="button" onClick={() => setShowPay(true)} className="whitespace-nowrap shrink-0">
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            {tPayments('record')}
          </Button>
        }
      />

      <DealDetailPanel dealId={dealId} />

      {showPay && deal && (
        <RecordPaymentDialog
          dealId={dealId}
          onClose={() => setShowPay(false)}
        />
      )}
    </div>
  )
}
