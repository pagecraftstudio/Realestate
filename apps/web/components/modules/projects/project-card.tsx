'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Building2, MapPin, Calendar, TrendingUp } from 'lucide-react'
import type { Project } from '@/lib/types-20b'
import { cn } from '@/lib/utils'
import { badgeStyles } from '@/components/ui/badge'
import { useFormatters } from '@/lib/hooks/use-formatters'

const PROJECT_STATUS_STYLES: Record<string, string> = {
  PLANNING:           'border-border bg-muted text-muted-foreground',
  UNDER_CONSTRUCTION: 'border-warning/30 bg-warning/10 text-warning',
  READY:              'border-success/30 bg-success/10 text-success',
  COMPLETED:          'border-info/30 bg-info/10 text-info',
  ON_HOLD:            'border-destructive/30 bg-destructive/10 text-destructive',
}

const KNOWN_PROJECT_STATUSES = new Set([
  'PLANNING',
  'UNDER_CONSTRUCTION',
  'READY',
  'COMPLETED',
  'ON_HOLD',
])

function AvailabilityBar({ summary }: { summary?: Record<string, number> }) {
  const t = useTranslations('projects')
  const { formatNumber } = useFormatters()
  if (!summary) return null
  const available = summary['AVAILABLE'] ?? 0
  const reserved = summary['RESERVED'] ?? 0
  const sold = (summary['SOLD'] ?? 0) + (summary['CONTRACTED'] ?? 0)
  const total = available + reserved + sold + (summary['ON_HOLD'] ?? 0) + (summary['UNAVAILABLE'] ?? 0)
  if (!total) return null

  return (
    <div className="mt-4 border-t border-border pt-3">
      <div className="mb-1.5 flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>{t('availableCount', { count: formatNumber(available) })}</span>
        <span>{t('totalCount', { count: formatNumber(total) })}</span>
      </div>
      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="bg-success" style={{ width: `${(available / total) * 100}%` }} />
        <div className="bg-info" style={{ width: `${(reserved / total) * 100}%` }} />
        <div className="bg-muted-foreground/50" style={{ width: `${(sold / total) * 100}%` }} />
      </div>
      <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        <span>{t('legendAvailable')}: <span className="font-medium text-success tabular-nums">{formatNumber(available)}</span></span>
        <span>{t('legendReserved')}: <span className="font-medium text-info tabular-nums">{formatNumber(reserved)}</span></span>
        <span>{t('legendSold')}: <span className="font-medium text-foreground tabular-nums">{formatNumber(sold)}</span></span>
      </div>
    </div>
  )
}

export function ProjectCard({ project }: { project: Project }) {
  const t = useTranslations('projects')
  const { formatDate, formatAmount, formatNumber } = useFormatters()

  const statusLabel = KNOWN_PROJECT_STATUSES.has(project.status)
    ? t(`statuses.${project.status}`)
    : project.status.replace(/_/g, ' ')

  return (
    <Link
      href={`/projects/${project.id}`}
      className="block rounded-lg border border-border bg-card p-5 transition-colors hover:border-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-foreground">{project.name}</h3>
          {project.developer && (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{project.developer}</p>
          )}
        </div>
        <span
          className={cn(
            badgeStyles({ tone: 'neutral' }),
            'shrink-0',
            PROJECT_STATUS_STYLES[project.status] ?? 'border-border bg-muted text-muted-foreground',
          )}
        >
          {statusLabel}
        </span>
      </div>

      <div className="space-y-1.5 text-xs text-muted-foreground">
        {project.city && (
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{[project.district, project.city].filter(Boolean).join(', ')}</span>
          </div>
        )}
        {project.completionDate && (
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t('completion')}{' '}
              {formatDate(project.completionDate, { month: 'short', year: 'numeric', day: undefined })}
            </span>
          </div>
        )}
        {project.startingPrice && (
          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums text-foreground font-medium">
              {t('fromPrice', { amount: formatAmount(project.startingPrice) })}
            </span>
          </div>
        )}
        {project._count && (
          <div className="flex items-center gap-1.5 tabular-nums">
            <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t('buildingsUnitsCount', {
                buildings: formatNumber(project._count.buildings),
                units: formatNumber(project._count.units),
              })}
            </span>
          </div>
        )}
      </div>

      <AvailabilityBar summary={project.unitStatusSummary} />
    </Link>
  )
}
