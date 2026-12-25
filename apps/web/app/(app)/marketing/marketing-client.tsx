'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  Plus, Megaphone, Users, BarChart3,
  Edit2, Trash2, ToggleLeft, ToggleRight,
} from 'lucide-react'
import {
  useCampaigns, useCreateCampaign, useUpdateCampaign,
  useDeleteCampaign, useCampaignStats, type CampaignsFilter,
} from '@/lib/hooks/use-campaigns'
import { useCan } from '@/lib/hooks/use-can'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { StatCard } from '@/components/ui/stat-card'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { useForm } from 'react-hook-form'
import type { Campaign } from '@/lib/types'

const SOURCES = [
  'WEBSITE', 'FACEBOOK', 'INSTAGRAM', 'WHATSAPP', 'GOOGLE_ADS',
  'PROPERTY_PORTAL', 'REFERRAL', 'PHONE', 'WALK_IN', 'MANUAL', 'IMPORT', 'OTHER',
] as const

const SOURCE_TONE: Record<string, 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'champagne'> = {
  FACEBOOK:        'info',
  INSTAGRAM:       'accent',
  GOOGLE_ADS:      'warning',
  WHATSAPP:        'success',
  WEBSITE:         'champagne',
  PROPERTY_PORTAL: 'accent',
  REFERRAL:        'success',
  PHONE:           'info',
}

function SourceBadge({ src }: { src: string }) {
  const tLeads = useTranslations('leads')
  const tone = SOURCE_TONE[src] ?? 'neutral'
  const label = SOURCES.includes(src as (typeof SOURCES)[number])
    ? tLeads(`sources.${src}`)
    : src.replace(/_/g, ' ')
  return <Badge tone={tone}>{label}</Badge>
}

// ─── Stats chip ───────────────────────────────────────────────────────────────

function CampaignStatsChip({ id }: { id: string }) {
  const t = useTranslations('marketing')
  const { formatNumber, formatPercent } = useFormatters()
  const { data } = useCampaignStats(id)
  if (!data) return null
  return (
    <span className="text-xs text-muted-foreground tabular-nums">
      {t('performanceSummary', {
        total: formatNumber(data.total),
        rate: formatPercent(data.conversionRate, { maximumFractionDigits: 1 }),
      })}
    </span>
  )
}

// ─── Form dialog ──────────────────────────────────────────────────────────────

type FormValues = {
  name: string
  source: string
  description: string
  budget: string
  startDate: string
  endDate: string
  isActive: boolean
}

function CampaignFormDialog({
  open,
  onOpenChange,
  campaign,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  campaign?: Campaign | null
}) {
  const t = useTranslations('marketing')
  const tLeads = useTranslations('leads')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const isEdit = !!campaign
  const create = useCreateCampaign()
  const update = useUpdateCampaign(campaign?.id ?? '')
  const [submitError, setSubmitError] = useState('')

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<FormValues>({
    defaultValues: {
      name: campaign?.name ?? '',
      source: campaign?.source ?? 'FACEBOOK',
      description: campaign?.description ?? '',
      budget: campaign?.budget ?? '',
      startDate: campaign?.startDate?.slice(0, 10) ?? '',
      endDate: campaign?.endDate?.slice(0, 10) ?? '',
      isActive: campaign?.isActive ?? true,
    },
  })

  const onSubmit = async (v: FormValues) => {
    setSubmitError('')
    const payload = {
      name: v.name,
      source: v.source,
      description: v.description || undefined,
      budget: v.budget ? Number(v.budget) : undefined,
      startDate: v.startDate ? new Date(v.startDate).toISOString() : undefined,
      endDate: v.endDate ? new Date(v.endDate).toISOString() : undefined,
      isActive: v.isActive,
    }
    try {
      if (isEdit) {
        await update.mutateAsync(payload)
      } else {
        await create.mutateAsync(payload)
      }
      onOpenChange(false)
      reset()
    } catch {
      setSubmitError(tErrors('saveFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? t('editCampaign') : t('newCampaign')}</DialogTitle>
        </DialogHeader>

        {submitError && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="camp-name" className="text-xs font-medium text-muted-foreground">
                {t('fields.name')} *
              </label>
              <input
                id="camp-name"
                {...register('name', { required: true })}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder={t('fields.namePlaceholder')}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="camp-source" className="text-xs font-medium text-muted-foreground">
                {t('fields.source')} *
              </label>
              <select
                id="camp-source"
                {...register('source')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>{tLeads(`sources.${s}`)}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="camp-budget" className="text-xs font-medium text-muted-foreground">
                {t('fields.budget')}
              </label>
              <input
                id="camp-budget"
                {...register('budget')}
                dir="ltr"
                type="number"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder={t('fields.budgetPlaceholder')}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="camp-start" className="text-xs font-medium text-muted-foreground">
                {t('fields.startDate')}
              </label>
              <input
                id="camp-start"
                {...register('startDate')}
                dir="ltr"
                type="date"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="camp-end" className="text-xs font-medium text-muted-foreground">
                {t('fields.endDate')}
              </label>
              <input
                id="camp-end"
                {...register('endDate')}
                dir="ltr"
                type="date"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="camp-desc" className="text-xs font-medium text-muted-foreground">
                {t('fields.description')}
              </label>
              <textarea
                id="camp-desc"
                {...register('description')}
                rows={2}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder={t('fields.descriptionPlaceholder')}
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                {...register('isActive')}
                type="checkbox"
                id="isActive"
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <label htmlFor="isActive" className="text-sm text-foreground">
                {t('fields.isActive')}
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isSubmitting ? t('saving') : isEdit ? t('saveChanges') : t('createCampaign')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Row toggle button ────────────────────────────────────────────────────────

function ToggleActiveButton({ campaign }: { campaign: Campaign }) {
  const t = useTranslations('marketing')
  const update = useUpdateCampaign(campaign.id)
  const label = campaign.isActive ? t('deactivate') : t('activate')
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={() => update.mutate({ isActive: !campaign.isActive })}
      className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {campaign.isActive
        ? <ToggleRight className="h-4 w-4 text-success" aria-hidden="true" />
        : <ToggleLeft className="h-4 w-4" aria-hidden="true" />}
    </button>
  )
}

export function MarketingClient() {
  const t = useTranslations('marketing')
  const tLeads = useTranslations('leads')
  const tCommon = useTranslations('common')
  const { formatAmount, formatDate, formatNumber } = useFormatters()
  const { can } = useCan()
  const canCreate = can('campaigns', 'create')
  const canUpdate = can('campaigns', 'update')
  const canDelete = can('campaigns', 'delete')

  const [filter, setFilter] = useState<CampaignsFilter>({ page: 1, limit: 20 })
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Campaign | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null)

  const { data, isLoading, isError, refetch } = useCampaigns(filter)
  const deleteCampaign = useDeleteCampaign()

  const campaigns = data?.data ?? []
  const meta = data?.meta

  const totalLeads = campaigns.reduce((s, c) => s + c._count.leads, 0)
  const activeCamps = campaigns.filter((c) => c.isActive).length

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        className="mb-0"
        actions={
          canCreate ? (
            <Button
              onClick={() => {
                setEditing(null)
                setShowForm(true)
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('newCampaign')}
            </Button>
          ) : undefined
        }
      />

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label={t('kpis.totalCampaigns')} value={meta?.total ?? 0} icon={Megaphone} accent="indigo" />
        <StatCard label={t('kpis.active')} value={activeCamps} icon={ToggleRight} accent="green" />
        <StatCard label={t('kpis.totalLeads')} value={totalLeads} icon={Users} accent="default" />
        <StatCard label={t('kpis.thisPage')} value={campaigns.length} icon={BarChart3} accent="default" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={t('allSources')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, source: e.target.value || undefined, page: 1 }))}
        >
          <option value="">{t('allSources')}</option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>{tLeads(`sources.${s}`)}</option>
          ))}
        </select>
        <select
          aria-label={t('allStatuses')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({
            ...f,
            isActive: e.target.value === '' ? undefined : e.target.value === 'true',
            page: 1,
          }))}
        >
          <option value="">{t('allStatuses')}</option>
          <option value="true">{t('active')}</option>
          <option value="false">{t('inactive')}</option>
        </select>
        <input
          type="text"
          placeholder={t('searchPlaceholder')}
          className="h-9 w-56 rounded-md border border-input bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setFilter((f) => ({ ...f, search: e.target.value || undefined, page: 1 }))}
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <DataTableSkeleton rows={5} />
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : campaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={t('noCampaigns')}
          description={t('noCampaignsDesc')}
        />
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('cols.campaign')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.source')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('cols.budget')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.dates')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.performance')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('cols.status')}</DataTableHeaderCell>
              {(canUpdate || canDelete) && (
                <DataTableHeaderCell align="end">
                  <span className="sr-only">{tCommon('actions')}</span>
                </DataTableHeaderCell>
              )}
            </tr>
          </DataTableHead>
          <DataTableBody>
            {campaigns.map((c) => (
              <tr key={c.id} className="transition-colors hover:bg-muted/40">
                <td className="px-4 py-3">
                  <p className="font-medium text-foreground">{c.name}</p>
                  {c.description && (
                    <p className="line-clamp-1 max-w-xs text-xs text-muted-foreground">{c.description}</p>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <SourceBadge src={c.source} />
                </td>
                <td className="px-4 py-3 text-end text-foreground tabular-nums whitespace-nowrap">
                  {c.budget
                    ? formatAmount(c.budget)
                    : <span className="text-muted-foreground">—</span>}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                  {c.startDate ? formatDate(c.startDate) : '—'}
                  {c.endDate && (
                    <>
                      {' '}
                      <span className="inline-block rtl:rotate-180" aria-hidden="true">→</span>{' '}
                      {formatDate(c.endDate)}
                    </>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="text-xs">{t('leadsCount', { count: formatNumber(c._count.leads) })}</span>
                  </div>
                  <CampaignStatsChip id={c.id} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge value={c.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </td>
                {(canUpdate || canDelete) && (
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      {canUpdate && <ToggleActiveButton campaign={c} />}
                      {canUpdate && (
                        <button
                          type="button"
                          aria-label={tCommon('edit')}
                          onClick={() => {
                            setEditing(c)
                            setShowForm(true)
                          }}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Edit2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          aria-label={tCommon('delete')}
                          onClick={() => setDeleteTarget(c)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </DataTableBody>
        </DataTableCard>
      )}

      {meta && meta.pages > 1 && (
        <Pagination
          page={meta.page}
          pages={meta.pages}
          total={meta.total}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}

      {(canCreate || canUpdate) && (
        <CampaignFormDialog
          key={editing?.id ?? (showForm ? 'new' : 'closed')}
          open={showForm}
          onOpenChange={setShowForm}
          campaign={editing}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={deleteTarget ? t('deleteConfirm', { name: deleteTarget.name }) : ''}
        description={t('deleteDesc')}
        confirmLabel={tCommon('delete')}
        variant="destructive"
        loading={deleteCampaign.isPending}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteCampaign.mutateAsync(deleteTarget.id)
            setDeleteTarget(null)
          }
        }}
        onCancel={() => setDeleteTarget(null)}
        onOpenChange={(v) => {
          if (!v) setDeleteTarget(null)
        }}
      />
    </div>
  )
}
