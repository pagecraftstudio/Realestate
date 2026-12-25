'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus } from 'lucide-react'
import { OffersTable } from '@/components/modules/offers/offers-table'
import { OfferFormDialog } from '@/components/modules/offers/offer-form-dialog'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'

export default function OffersClient() {
  const t = useTranslations('offers')
  const [showCreate, setShowCreate] = useState(false)

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button type="button" onClick={() => setShowCreate(true)} className="whitespace-nowrap shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('newOffer')}
          </Button>
        }
      />
      <OffersTable />
      <OfferFormDialog open={showCreate} onOpenChange={setShowCreate} />
    </div>
  )
}
