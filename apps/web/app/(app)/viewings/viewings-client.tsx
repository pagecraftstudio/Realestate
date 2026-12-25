'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus } from 'lucide-react'
import { ViewingsList } from '@/components/modules/viewings/viewings-list'
import { ViewingScheduleDialog } from '@/components/modules/viewings/viewing-schedule-dialog'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'

export default function ViewingsClient() {
  const t = useTranslations('viewings')
  const [open, setOpen] = useState(false)

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title={t('title')}
        actions={
          <Button type="button" onClick={() => setOpen(true)} className="whitespace-nowrap shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('schedule')}
          </Button>
        }
      />
      <ViewingsList />
      <ViewingScheduleDialog open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
