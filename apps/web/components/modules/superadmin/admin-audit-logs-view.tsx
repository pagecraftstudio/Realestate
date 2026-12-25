'use client'

import { Fragment, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Search, ChevronDown, ChevronUp } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'

export function AdminAuditLogsView() {
  const t = useTranslations('superadmin')
  const { formatDate } = useFormatters()
  const { auditLogs } = useSuperadminState()

  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [entityFilter, setEntityFilter] = useState('ALL')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const actionTypes = Array.from(new Set(auditLogs.map((l) => l.action)))
  const entityTypes = Array.from(new Set(auditLogs.map((l) => l.targetType)))

  const filtered = auditLogs.filter((log) => {
    if (actionFilter !== 'ALL' && log.action !== actionFilter) return false
    if (entityFilter !== 'ALL' && log.targetType !== entityFilter) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      const hit =
        log.actorName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.targetLabel.toLowerCase().includes(q) ||
        (log.organizationName ?? '').toLowerCase().includes(q) ||
        (log.reason ?? '').toLowerCase().includes(q)
      if (!hit) return false
    }
    return true
  })

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('audit.title')}
        description={t('audit.subtitle')}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('audit.filters.searchPlaceholder')}
            className="ps-9"
          />
        </div>

        <select
          aria-label={t('audit.filters.action')}
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('audit.filters.action')}: {t('common.all')}</option>
          {actionTypes.map((act) => (
            <option key={act} value={act}>{act}</option>
          ))}
        </select>

        <select
          aria-label={t('audit.filters.entity')}
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('audit.filters.entity')}: {t('common.all')}</option>
          {entityTypes.map((ent) => (
            <option key={ent} value={ent}>{ent}</option>
          ))}
        </select>

        {(search || actionFilter !== 'ALL' || entityFilter !== 'ALL') && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('')
              setActionFilter('ALL')
              setEntityFilter('ALL')
            }}
          >
            {t('common.resetFilters')}
          </Button>
        )}
      </div>

      <DataTableCard>
        <DataTableHead>
          <tr>
            <DataTableHeaderCell>{t('audit.cols.timestamp')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('audit.cols.actor')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('audit.cols.action')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('audit.cols.target')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('audit.cols.organization')}</DataTableHeaderCell>
            <DataTableHeaderCell>{t('audit.cols.reason')}</DataTableHeaderCell>
            <DataTableHeaderCell align="end">{t('common.actions')}</DataTableHeaderCell>
          </tr>
        </DataTableHead>
        <DataTableBody>
          {filtered.map((log) => {
            const isExpanded = expandedId === log.id
            const hasDiff = !!(log.before || log.after)
            return (
              <Fragment key={log.id}>
                <tr className="text-[13px] transition-colors hover:bg-muted/40">
                  <td className="px-4 py-2.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <div className="font-medium text-foreground text-xs">{log.actorName}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">{log.actorRole}</div>
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap font-mono text-xs text-primary">
                    {log.action}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-foreground">
                    {log.targetLabel}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">
                    {log.organizationName ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground max-w-xs truncate">
                    {log.reason ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs"
                      onClick={() => setExpandedId(isExpanded ? null : log.id)}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isExpanded ? t('audit.hideDiff') : t('audit.showDiff')}</span>
                    </Button>
                  </td>
                </tr>
                {isExpanded && (
                  <tr className="bg-muted/25">
                    <td colSpan={7} className="px-4 py-3">
                      {hasDiff ? (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded-md border border-border bg-surface p-3 space-y-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              {t('audit.before')}
                            </p>
                            <pre dir="ltr" className="overflow-x-auto font-mono text-[11px] text-foreground">
                              {log.before ? JSON.stringify(log.before, null, 2) : 'null'}
                            </pre>
                          </div>
                          <div className="rounded-md border border-border bg-surface p-3 space-y-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              {t('audit.after')}
                            </p>
                            <pre dir="ltr" className="overflow-x-auto font-mono text-[11px] text-foreground">
                              {log.after ? JSON.stringify(log.after, null, 2) : 'null'}
                            </pre>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">{t('audit.noDiff')}</p>
                      )}
                      {log.reason && (
                        <p className="mt-2 text-xs text-foreground">
                          <span className="font-semibold text-muted-foreground me-1.5">
                            {t('audit.cols.reason')}:
                          </span>
                          {log.reason}
                        </p>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
          {filtered.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-xs text-muted-foreground">
                {t('common.noResults')}
              </td>
            </tr>
          )}
        </DataTableBody>
      </DataTableCard>
    </div>
  )
}
