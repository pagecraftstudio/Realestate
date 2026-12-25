'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { MapPin, Calendar, Building2 } from 'lucide-react'
import { useProject } from '@/lib/hooks/use-projects'
import { UnitHeatmap } from '@/components/modules/projects/unit-heatmap'
import { UnitsTable } from '@/components/modules/units/units-table'
import { ViewingScheduleDialog } from '@/components/modules/viewings/viewing-schedule-dialog'
import { PageHeader } from '@/components/shared/page-header'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { badgeStyles } from '@/components/ui/badge'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { cn } from '@/lib/utils'
import type { Unit } from '@/lib/types-20b'

const KNOWN_PROJECT_STATUSES = new Set([
  'PLANNING',
  'UNDER_CONSTRUCTION',
  'READY',
  'COMPLETED',
  'ON_HOLD',
])

const PROJECT_STATUS_STYLES: Record<string, string> = {
  PLANNING:           'border-border bg-muted text-muted-foreground',
  UNDER_CONSTRUCTION: 'border-warning/30 bg-warning/10 text-warning',
  READY:              'border-success/30 bg-success/10 text-success',
  COMPLETED:          'border-info/30 bg-info/10 text-info',
  ON_HOLD:            'border-destructive/30 bg-destructive/10 text-destructive',
}

const KNOWN_UNIT_TYPES = new Set([
  'APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE',
  'STUDIO', 'OFFICE', 'SHOP', 'WAREHOUSE', 'LAND_PLOT', 'OTHER',
])

const KNOWN_UNIT_FINISHINGS = new Set([
  'UNFINISHED', 'SEMI_FINISHED', 'FULLY_FINISHED', 'FURNISHED', 'SUPER_LUX',
])

type Tab = 'heatmap' | 'units'

export default function ProjectDetailClient({ id }: { id: string }) {
  const t = useTranslations('projects')
  const tUnits = useTranslations('units')
  const tViewings = useTranslations('viewings')
  const tPub = useTranslations('publishing')
  const tCommon = useTranslations('common')
  const { formatDate, formatAmount, formatArea, formatNumber } = useFormatters()
  const { data: project, isLoading, isError, refetch } = useProject(id)
  const [tab, setTab] = useState<Tab>('heatmap')
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null)
  const [viewingOpen, setViewingOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 rounded bg-muted animate-pulse" />
        <div className="h-64 rounded-lg border border-border bg-muted animate-pulse" />
      </div>
    )
  }

  if (isError || !project) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={t('detailTitle')}
          breadcrumbs={[
            { label: t('title'), href: '/projects' },
            { label: t('detailTitle') },
          ]}
        />
        <LoadErrorBanner message={t('notFound')} onRetry={() => void refetch()} />
      </div>
    )
  }

  const statusLabel = KNOWN_PROJECT_STATUSES.has(project.status)
    ? t(`statuses.${project.status}`)
    : project.status.replace(/_/g, ' ')

  return (
    <div className="space-y-6">
      <PageHeader
        title={project.name}
        description={project.developer ? t('byDeveloper', { name: project.developer }) : undefined}
        breadcrumbs={[
          { label: t('title'), href: '/projects' },
          { label: project.name },
        ]}
        meta={
          <span
            className={cn(
              badgeStyles({ tone: 'neutral' }),
              PROJECT_STATUS_STYLES[project.status] ?? 'border-border bg-muted text-muted-foreground',
            )}
          >
            {statusLabel}
          </span>
        }
      />

      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          {project.city && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              {[project.district, project.city, project.country].filter(Boolean).join(', ')}
            </span>
          )}
          {project.completionDate && (
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t('expectedCompletion', {
                date: formatDate(project.completionDate, { month: 'long', year: 'numeric', day: undefined }),
              })}
            </span>
          )}
          {project._count && (
            <span className="flex items-center gap-1.5 tabular-nums">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t('buildingsUnitsCount', {
                buildings: formatNumber(project._count.buildings),
                units: formatNumber(project._count.units),
              })}
            </span>
          )}
        </div>
        {project.description && (
          <p className="text-sm text-muted-foreground leading-relaxed">{project.description}</p>
        )}
        {project.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {project.amenities.map((a) => (
              <span
                key={a}
                className="rounded-sm border border-border bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              >
                {a}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-1 border-b border-border" role="tablist">
        {([
          ['heatmap', t('availabilityMap')],
          ['units', t('units')],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              'border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
              tab === key
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'heatmap' ? (
        <div className="space-y-5">
          {project.buildings?.map((building) => (
            <div key={building.id} className="rounded-lg border border-border bg-card p-5">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Building2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                {building.name}
                <span className="text-xs font-normal text-muted-foreground tabular-nums">
                  · {t('floorsCount', { count: building.floorsCount })}
                </span>
              </h2>
              {building.floors?.length ? (
                <UnitHeatmap
                  floors={building.floors}
                  onUnitClick={(unit) => setSelectedUnit(unit)}
                />
              ) : (
                <p className="text-sm text-muted-foreground">{t('noFloorData')}</p>
              )}
            </div>
          ))}
          {!project.buildings?.length && (
            <div className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
              {t('noBuildingsYet')}
            </div>
          )}
        </div>
      ) : (
        <UnitsTable projectId={id} />
      )}

      {/* Radix Unit Quick Preview Dialog */}
      <Dialog
        open={!!selectedUnit && !viewingOpen}
        onOpenChange={(open) => { if (!open) setSelectedUnit(null) }}
      >
        <DialogContent className="max-w-sm">
          {selectedUnit && (
            <>
              <DialogHeader>
                <DialogTitle>{tUnits('unitTitle', { number: selectedUnit.unitNumber })}</DialogTitle>
                <DialogDescription>
                  {KNOWN_UNIT_TYPES.has(selectedUnit.unitType)
                    ? tUnits(`types.${selectedUnit.unitType}`)
                    : selectedUnit.unitType.replace(/_/g, ' ')}
                </DialogDescription>
              </DialogHeader>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">{tUnits('status')}</dt>
                  <dd><StatusBadge value={selectedUnit.status} /></dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{tUnits('price')}</dt>
                  <dd className="font-medium text-foreground tabular-nums">{formatAmount(selectedUnit.price)}</dd>
                </div>
                {selectedUnit.area && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">{tUnits('areaLabel')}</dt>
                    <dd className="font-medium text-foreground tabular-nums">{formatArea(selectedUnit.area)}</dd>
                  </div>
                )}
                {selectedUnit.bedrooms != null && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">{tUnits('bedrooms')}</dt>
                    <dd className="font-medium text-foreground tabular-nums">{formatNumber(selectedUnit.bedrooms)}</dd>
                  </div>
                )}
                {selectedUnit.view && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">{tUnits('view')}</dt>
                    <dd className="font-medium text-foreground">{selectedUnit.view}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{tUnits('finishing')}</dt>
                  <dd className="font-medium text-foreground">
                    {KNOWN_UNIT_FINISHINGS.has(selectedUnit.finishing)
                      ? tUnits(`finishings.${selectedUnit.finishing}`)
                      : selectedUnit.finishing.replace(/_/g, ' ')}
                  </dd>
                </div>
              </dl>
              <DialogFooter className="sm:justify-between">
                <Button asChild variant="outline" className="flex-1">
                  <Link href={`/units/${selectedUnit.id}`}>{tCommon('viewDetails')}</Link>
                </Button>
                {selectedUnit.status === 'AVAILABLE' && (
                  <Button type="button" onClick={() => setViewingOpen(true)} className="flex-1">
                    {tViewings('schedule')}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Marketplace Publishing Summary */}
      <div className="rounded-lg border border-border bg-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h2 className="text-sm font-semibold text-foreground">{tPub('listingsTitle')}</h2>
          <p className="text-xs text-muted-foreground">{tPub('optInPolicyNote')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/settings?tab=marketplace">{tPub('optInTitle')}</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/marketplace-listings">{tPub('listingsTitle')}</Link>
          </Button>
        </div>
      </div>

      <ViewingScheduleDialog
        open={viewingOpen}
        onClose={() => { setViewingOpen(false); setSelectedUnit(null) }}
        prefillUnitId={selectedUnit?.id}
      />
    </div>
  )
}
