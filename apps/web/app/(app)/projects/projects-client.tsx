'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus, Building2, Search } from 'lucide-react'
import { useProjects, type ProjectsFilter } from '@/lib/hooks/use-projects'
import { ProjectCard } from '@/components/modules/projects/project-card'
import { ProjectFormDialog } from '@/components/modules/projects/project-form-dialog'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { Pagination } from '@/components/shared/pagination'
import { Button } from '@/components/ui/button'

const STATUSES = ['PLANNING', 'UNDER_CONSTRUCTION', 'READY', 'COMPLETED', 'ON_HOLD']

export default function ProjectsClient() {
  const t = useTranslations('projects')
  const [filter, setFilter] = useState<ProjectsFilter>({ page: 1, limit: 20 })
  const [showCreate, setShowCreate] = useState(false)
  const { data, isLoading, isError, refetch } = useProjects(filter)

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={data ? t('countSummary', { count: data.meta.total }) : undefined}
        actions={
          <Button type="button" onClick={() => setShowCreate(true)} className="whitespace-nowrap shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('newProject')}
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="text"
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchPlaceholder')}
            className="h-9 w-56 rounded-md border border-input bg-surface ps-8 pe-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onChange={(e) => setFilter((f) => ({ ...f, search: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <select
          aria-label={t('allStatuses')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))}
        >
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{t(`statuses.${s}`)}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 rounded-lg border border-border bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState
          icon={Building2}
          title={t('noProjects')}
          description={t('noProjectsDesc')}
          action={
            <Button type="button" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('newProject')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.data.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}

      {data && data.meta.pages > 1 && (
        <Pagination
          page={data.meta.page}
          pages={data.meta.pages}
          total={data.meta.total}
          limit={data.meta.limit}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}

      <ProjectFormDialog open={showCreate} onOpenChange={setShowCreate} />
    </div>
  )
}
