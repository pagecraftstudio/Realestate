'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Calendar, Plus } from 'lucide-react'
import { ViewingsList } from '@/components/modules/viewings/viewings-list'
import { ViewingScheduleDialog } from '@/components/modules/viewings/viewing-schedule-dialog'

export default function ViewingsClient() {
  const t = useTranslations('viewings')
  const [open, setOpen] = useState(false)

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-zinc-400" />
          {t('title')}
        </h1>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
        >
          <Plus className="h-4 w-4" />
          {t('schedule')}
        </button>
      </div>
      <ViewingsList />
      <ViewingScheduleDialog open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
