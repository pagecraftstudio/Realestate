'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { PaymentsTable } from '@/components/modules/payments/payments-table'
import { RecordPaymentDialog } from '@/components/modules/payments/record-payment-dialog'
import { useCan } from '@/lib/hooks/use-can'

export function PaymentsClient() {
  const t = useTranslations('payments')
  const { can } = useCan()
  const canRecord = can('payments', 'create')
  const [recordOpen, setRecordOpen] = useState(false)

  return (
    <div>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canRecord ? (
            <Button onClick={() => setRecordOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('record')}
            </Button>
          ) : undefined
        }
      />
      <PaymentsTable />
      {canRecord && (
        <RecordPaymentDialog
          open={recordOpen}
          onOpenChange={setRecordOpen}
        />
      )}
    </div>
  )
}
