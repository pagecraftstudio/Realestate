'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { TasksTable } from '@/components/modules/tasks/tasks-table'
import { CreateTaskDialog } from '@/components/modules/tasks/create-task-dialog'
import { useCan } from '@/lib/hooks/use-can'

export function TasksClient() {
  const t = useTranslations('tasks')
  const { can } = useCan()
  const canCreate = can('tasks', 'create')
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <div>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canCreate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('new')}
            </Button>
          ) : undefined
        }
      />

      <TasksTable />

      {canCreate && <CreateTaskDialog open={createOpen} onOpenChange={setCreateOpen} />}
    </div>
  )
}
