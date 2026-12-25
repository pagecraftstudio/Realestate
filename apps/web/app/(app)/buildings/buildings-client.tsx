'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus, Building2, Search, Trash2 } from 'lucide-react'
import { useProjects } from '@/lib/hooks/use-projects'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { EmptyState } from '@/components/shared/empty-state'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { PageHeader } from '@/components/shared/page-header'
import { LoadErrorBanner } from '@/components/shared/data-table'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useFormatters } from '@/lib/hooks/use-formatters'

interface Building {
  id: string
  name: string
  floorsCount: number
  description: string | null
  projects?: { name: string }
  project?: { name: string }
}

function useBuildings(filter: { projectId?: string } = {}) {
  return useQuery({
    queryKey: ['buildings', filter],
    queryFn: async () => (await api.get('/api/v1/buildings', { params: { ...filter, limit: 100 } })).data,
  })
}

function useCreateBuilding() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: { projectId: string; name: string; floorsCount: number; description?: string }) =>
      (await api.post('/api/v1/buildings', data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['buildings'] }),
  })
}

function useDeleteBuilding() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/api/v1/buildings/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['buildings'] }),
  })
}

const inputCls =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function NewBuildingDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const t = useTranslations('buildings')
  const tCommon = useTranslations('common')
  const { data: projects } = useProjects({ limit: 100 })
  const create = useCreateBuilding()
  const [form, setForm] = useState({ projectId: '', name: '', floorsCount: 1, description: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.projectId) { setError(t('errors.projectRequired')); return }
    if (!form.name.trim()) { setError(t('errors.nameRequired')); return }
    setSaving(true)
    setError('')
    try {
      await create.mutateAsync({
        projectId: form.projectId,
        name: form.name.trim(),
        floorsCount: Math.max(1, Number(form.floorsCount) || 1),
        description: form.description.trim() || undefined,
      })
      setForm({ projectId: '', name: '', floorsCount: 1, description: '' })
      onOpenChange(false)
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string; message?: string } } }
      setError(err?.response?.data?.message ?? err?.response?.data?.detail ?? t('errors.createFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('newBuilding')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="building-project" className="mb-1 block text-xs font-medium text-muted-foreground">
              {t('fields.project')} *
            </label>
            <select
              id="building-project"
              className={inputCls}
              value={form.projectId}
              onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value }))}
            >
              <option value="">{t('fields.selectProject')}</option>
              {projects?.data?.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="building-name" className="mb-1 block text-xs font-medium text-muted-foreground">
              {t('fields.name')} *
            </label>
            <input
              id="building-name"
              className={inputCls}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={t('fields.namePlaceholder')}
            />
          </div>
          <div>
            <label htmlFor="building-floors" className="mb-1 block text-xs font-medium text-muted-foreground">
              {t('fields.floors')}
            </label>
            <input
              id="building-floors"
              type="number"
              min={1}
              dir="ltr"
              className={`${inputCls} text-start tabular-nums`}
              value={form.floorsCount}
              onChange={(e) => setForm((f) => ({ ...f, floorsCount: Number(e.target.value) }))}
            />
          </div>
          <div>
            <label htmlFor="building-desc" className="mb-1 block text-xs font-medium text-muted-foreground">
              {t('fields.description')}
            </label>
            <textarea
              id="building-desc"
              className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? t('creating') : t('createSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function BuildingsClient() {
  const t = useTranslations('buildings')
  const tCommon = useTranslations('common')
  const { formatNumber } = useFormatters()
  const [showNew, setShowNew] = useState(false)
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Building | null>(null)
  const { data: projects } = useProjects({ limit: 100 })
  const { data, isLoading, isError, refetch } = useBuildings({ projectId: projectFilter || undefined })
  const del = useDeleteBuilding()

  const buildings: Building[] = ((data as { data?: Building[] })?.data ?? []).filter((b) =>
    !search || b.name.toLowerCase().includes(search.toLowerCase()),
  )
  const totalCount = (data as { meta?: { total?: number } })?.meta?.total ?? 0

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('countSummary', { count: totalCount })}
        actions={
          <Button type="button" onClick={() => setShowNew(true)} className="whitespace-nowrap shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('newBuilding')}
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            className="h-9 w-52 rounded-md border border-input bg-surface ps-8 pe-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label={t('allProjects')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
        >
          <option value="">{t('allProjects')}</option>
          {projects?.data?.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 rounded-lg border border-border bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : buildings.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={t('noBuildings')}
          description={t('noBuildingsDesc')}
          action={
            <Button type="button" onClick={() => setShowNew(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('newBuilding')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {buildings.map((b) => {
            const projectName = b.project?.name ?? b.projects?.name
            return (
              <div
                key={b.id}
                className="group rounded-lg border border-border bg-card p-5 transition-colors hover:border-accent/60"
              >
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{b.name}</p>
                      {projectName && <p className="truncate text-xs text-muted-foreground">{projectName}</p>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(b)}
                    aria-label={tCommon('delete')}
                    className="rounded p-1.5 text-destructive opacity-0 transition-all hover:bg-destructive/10 focus:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="rounded-md bg-muted/50 px-3 py-2.5">
                  <p className="text-xs text-muted-foreground">{t('floors')}</p>
                  <p className="text-xl font-semibold text-foreground tabular-nums">
                    {formatNumber(b.floorsCount)}
                  </p>
                </div>
                {b.description && (
                  <p className="mt-2.5 line-clamp-2 text-xs text-muted-foreground">{b.description}</p>
                )}
              </div>
            )
          })}
        </div>
      )}

      <NewBuildingDialog open={showNew} onOpenChange={setShowNew} />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        title={t('deleteConfirm')}
        description={t('deleteDesc')}
        confirmLabel={tCommon('delete')}
        danger
        loading={del.isPending}
        onConfirm={async () => {
          if (deleteTarget) {
            await del.mutateAsync(deleteTarget.id)
            setDeleteTarget(null)
          }
        }}
      />
    </div>
  )
}
