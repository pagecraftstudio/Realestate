'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useCreateTask, type TaskPriority } from '@/lib/hooks/use-tasks'

const PRIORITIES: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
}

export function CreateTaskDialog({ open, onOpenChange }: Props) {
  const t = useTranslations('tasks')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')

  const create = useCreateTask()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
  const [submitError, setSubmitError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setSubmitError('')
    try {
      await create.mutateAsync({
        title: title.trim(),
        description: description || undefined,
        dueAt: dueAt || undefined,
        priority,
      })
      setTitle('')
      setDescription('')
      setDueAt('')
      setPriority('MEDIUM')
      onOpenChange(false)
    } catch {
      setSubmitError(tErrors('saveFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('createTitle')}</DialogTitle>
        </DialogHeader>

        {submitError && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="task-title" className="text-xs font-medium text-muted-foreground">
              {t('titleLabel')} *
            </label>
            <input
              id="task-title"
              required
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-start text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('titlePlaceholder')}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-desc" className="text-xs font-medium text-muted-foreground">
              {t('descLabel')}
            </label>
            <textarea
              id="task-desc"
              rows={3}
              className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-start text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('descPlaceholder')}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="task-due" className="text-xs font-medium text-muted-foreground">
                {t('dueAt')}
              </label>
              <input
                id="task-due"
                type="datetime-local"
                dir="ltr"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="task-priority" className="text-xs font-medium text-muted-foreground">
                {t('priority')}
              </label>
              <select
                id="task-priority"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{t(`priorities.${p}`)}</option>
                ))}
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" loading={create.isPending} disabled={!title.trim()}>
              {create.isPending ? t('creating') : t('createSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
