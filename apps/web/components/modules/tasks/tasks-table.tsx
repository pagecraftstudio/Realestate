'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { CheckCircle2, Circle, Trash2, Clock } from 'lucide-react'
import {
  useTasks,
  useCompleteTask,
  useDeleteTask,
  type TaskPriority,
  type TaskStatus,
} from '@/lib/hooks/use-tasks'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { EmptyState } from '@/components/shared/empty-state'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { Pagination } from '@/components/shared/pagination'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
  DataTableSkeleton,
  LoadErrorBanner,
} from '@/components/shared/data-table'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const PRIORITY_TONE: Record<TaskPriority, 'neutral' | 'info' | 'warning' | 'destructive'> = {
  LOW:    'neutral',
  MEDIUM: 'info',
  HIGH:   'warning',
  URGENT: 'destructive',
}

const KNOWN_PRIORITIES = new Set(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])

function CompleteBtn({
  id,
  status,
  canUpdate,
}: {
  id: string
  status: TaskStatus
  canUpdate: boolean
}) {
  const t = useTranslations('tasks')
  const complete = useCompleteTask(id)
  if (status === 'DONE' || status === 'CANCELLED') {
    return <CheckCircle2 className="h-4 w-4 text-success" aria-label={t(`statuses.${status}`)} />
  }
  if (!canUpdate) {
    return <Circle className="h-4 w-4 text-muted-foreground/50" aria-hidden="true" />
  }
  return (
    <button
      type="button"
      onClick={() => complete.mutate()}
      disabled={complete.isPending}
      className="rounded-full p-0.5 text-muted-foreground transition-colors hover:text-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      title={t('markDone')}
      aria-label={t('markDone')}
    >
      <Circle className="h-4 w-4" aria-hidden="true" />
    </button>
  )
}

function DeleteBtn({ id }: { id: string }) {
  const t = useTranslations('tasks')
  const [open, setOpen] = useState(false)
  const del = useDeleteTask(id)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('delete')}
        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('deleteConfirm')}
        description={t('deleteDesc')}
        confirmLabel={t('delete')}
        danger
        loading={del.isPending}
        onConfirm={() => del.mutateAsync().then(() => setOpen(false))}
      />
    </>
  )
}

const STATUSES: TaskStatus[] = ['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED']
const PRIORITIES: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']

export function TasksTable() {
  const t = useTranslations('tasks')
  const tCommon = useTranslations('common')
  const { formatDate } = useFormatters()
  const { can } = useCan()
  const canUpdate = can('tasks', 'update')
  const canDelete = can('tasks', 'delete')

  const [filter, setFilter] = useState({ page: 1, limit: 20, status: '' as string, priority: '' as string })
  const { data, isLoading, isError, refetch } = useTasks({
    page:     filter.page,
    limit:    filter.limit,
    status:   filter.status   || undefined,
    priority: filter.priority || undefined,
  } as Parameters<typeof useTasks>[0])

  const renderDueDate = (d: string | null) => {
    if (!d) return <span className="text-muted-foreground">—</span>
    const dt = new Date(d)
    const past = dt < new Date()
    return (
      <span className={cn('text-xs tabular-nums', past ? 'font-medium text-destructive' : 'text-muted-foreground')}>
        {formatDate(d)}
      </span>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={t('allStatuses')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={filter.status}
          onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value, page: 1 }))}
        >
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{t(`statuses.${s}`)}</option>
          ))}
        </select>
        <select
          aria-label={t('allPriorities')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={filter.priority}
          onChange={(e) => setFilter((f) => ({ ...f, priority: e.target.value, page: 1 }))}
        >
          <option value="">{t('allPriorities')}</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{t(`priorities.${p}`)}</option>
          ))}
        </select>
      </div>

      {isError && <LoadErrorBanner onRetry={() => void refetch()} />}

      {isLoading ? (
        <DataTableSkeleton rows={6} />
      ) : !isError && !data?.data.length ? (
        <EmptyState
          icon={<Clock className="h-8 w-8" aria-hidden="true" />}
          title={t('empty')}
          description={t('emptyDesc')}
        />
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell className="w-10">
                <span className="sr-only">{t('cols.complete')}</span>
              </DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.title')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.priority')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.status')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.due')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.assignee')}</DataTableHeaderCell>
              {canDelete && (
                <DataTableHeaderCell align="end">
                  <span className="sr-only">{tCommon('actions')}</span>
                </DataTableHeaderCell>
              )}
            </tr>
          </DataTableHead>
          <DataTableBody>
            {(data?.data ?? []).map((task) => {
              const priorityKey = String(task.priority)
              const priorityLabel = KNOWN_PRIORITIES.has(priorityKey)
                ? t(`priorities.${priorityKey}`)
                : priorityKey
              const tone = PRIORITY_TONE[task.priority] ?? 'neutral'

              return (
                <tr
                  key={task.id}
                  className={cn(
                    'transition-colors hover:bg-muted/40',
                    task.status === 'DONE' && 'opacity-60',
                  )}
                >
                  <td className="px-4 py-3">
                    <CompleteBtn id={task.id} status={task.status} canUpdate={canUpdate} />
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('font-medium text-foreground', task.status === 'DONE' && 'line-through text-muted-foreground')}>
                      {task.title}
                    </span>
                    {task.description && (
                      <p className="mt-0.5 max-w-xs truncate text-xs text-muted-foreground">{task.description}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Badge tone={tone}>{priorityLabel}</Badge>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge value={String(task.status)} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{renderDueDate(task.dueAt)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {task.assignee ? (
                      <AgentAvatar
                        agent={{
                          id: task.assignee.id,
                          profile: task.assignee.profile ? { ...task.assignee.profile, avatarUrl: null } : null,
                        }}
                        size="sm"
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">{t('unassigned')}</span>
                    )}
                  </td>
                  {canDelete && (
                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      <DeleteBtn id={task.id} />
                    </td>
                  )}
                </tr>
              )
            })}
          </DataTableBody>
        </DataTableCard>
      )}

      {data && (
        <Pagination
          page={filter.page}
          pages={data.meta.pages}
          total={data.meta.total}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}
    </div>
  )
}
