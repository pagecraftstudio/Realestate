'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import {
  AlertCircle, ArrowLeft, Phone, MessageCircle, Mail, Edit, Archive,
  MapPin, DollarSign, BedDouble, Calendar, Building2,
} from 'lucide-react'
import { useLead, useUpdateLead, useArchiveLead } from '@/lib/hooks/use-leads'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { StatusBadge } from '@/components/shared/status-badge'
import { ScoreBadge } from '@/components/shared/score-badge'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { LeadTimeline } from '@/components/modules/leads/lead-timeline'
import { LeadFormDialog } from '@/components/modules/leads/lead-form-dialog'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'

const STATUSES = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'UNQUALIFIED',
  'VIEWING_SCHEDULED',
  'VIEWING_COMPLETED',
  'NEGOTIATION',
  'RESERVED',
  'WON',
  'LOST',
]

const KNOWN_PROPERTY_TYPES = new Set(['RESIDENTIAL', 'COMMERCIAL', 'ADMINISTRATIVE', 'RETAIL', 'LAND', 'OTHER'])
const KNOWN_PURPOSES = new Set(['OWN_USE', 'INVESTMENT', 'RENTAL', 'RESALE', 'UNDECIDED'])
const KNOWN_FINANCING = new Set(['CASH', 'MORTGAGE', 'INSTALLMENT', 'UNDECIDED'])
const KNOWN_SOURCES = new Set([
  'WEBSITE', 'FACEBOOK', 'INSTAGRAM', 'WHATSAPP', 'GOOGLE_ADS',
  'PROPERTY_PORTAL', 'REFERRAL', 'PHONE', 'WALK_IN', 'MANUAL', 'IMPORT', 'OTHER',
])

export function LeadDetailClient({ id }: { id: string }) {
  const t = useTranslations('leads')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { formatAmount, formatDate, formatDateTime, formatNumber } = useFormatters()

  const { data: lead, isLoading, isError, refetch } = useLead(id)
  const update = useUpdateLead(id)
  const archive = useArchiveLead(id)
  const [showEdit, setShowEdit] = useState(false)
  const [showArchive, setShowArchive] = useState(false)

  const fmtAmount = (n: string | null) => (n ? formatAmount(n) : '—')

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 rounded bg-muted animate-pulse" />
        <div className="h-48 rounded-lg bg-muted animate-pulse" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-4 max-w-5xl">
        <Link href="/leads" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('backToLeads')}
        </Link>
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {tErrors('loadFailed')}
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-md border border-destructive/30 px-3 py-1 text-xs font-medium hover:bg-destructive/10 transition-colors"
          >
            {tCommon('retry')}
          </button>
        </div>
      </div>
    )
  }

  if (!lead) return <p className="text-muted-foreground">{t('notFound')}</p>

  const preferredTypeLabel = lead.preferredType
    ? KNOWN_PROPERTY_TYPES.has(lead.preferredType)
      ? t(`propertyTypes.${lead.preferredType}`)
      : lead.preferredType.replace(/_/g, ' ')
    : '—'

  const purposeLabel = lead.purchasePurpose
    ? KNOWN_PURPOSES.has(lead.purchasePurpose)
      ? t(`purposes.${lead.purchasePurpose}`)
      : lead.purchasePurpose.replace(/_/g, ' ')
    : '—'

  const financingLabel = lead.financingPref
    ? KNOWN_FINANCING.has(lead.financingPref)
      ? t(`financingOptions.${lead.financingPref}`)
      : lead.financingPref.replace(/_/g, ' ')
    : '—'

  const sourceLabel = KNOWN_SOURCES.has(lead.source)
    ? t(`sources.${lead.source}`)
    : lead.source.replace(/_/g, ' ')

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Back */}
      <Link href="/leads" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('backToLeads')}
      </Link>

      {/* Header card */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-semibold text-foreground">{lead.fullName}</h1>
              <StatusBadge value={lead.status} />
              <StatusBadge value={lead.temperature} variant="temperature" />
              <ScoreBadge score={lead.leadScore} />
            </div>

            {/* Quick contact actions */}
            <div className="flex items-center gap-3 mt-3 flex-wrap">
              {lead.phone && (
                <a href={`tel:${lead.phone}`} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                  <Phone className="h-4 w-4" />
                  <span dir="ltr">{lead.phone}</span>
                </a>
              )}
              {lead.whatsapp && (
                <a
                  href={`https://wa.me/${lead.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-sm text-success hover:underline"
                >
                  <MessageCircle className="h-4 w-4" /> {t('whatsapp')}
                </a>
              )}
              {lead.email && (
                <a href={`mailto:${lead.email}`} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                  <Mail className="h-4 w-4" />
                  <span dir="ltr">{lead.email}</span>
                </a>
              )}
              {(lead.city || lead.country) && (
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" /> {[lead.city, lead.country].filter(Boolean).join(', ')}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEdit(true)}
              className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted transition-colors"
            >
              <Edit className="h-3.5 w-3.5" /> {tCommon('edit')}
            </button>
            <button
              type="button"
              onClick={() => setShowArchive(true)}
              className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted transition-colors"
            >
              <Archive className="h-3.5 w-3.5" /> {t('archive')}
            </button>
          </div>
        </div>

        {/* Status pipeline bar */}
        <div className="mt-5 flex gap-1 overflow-x-auto">
          {STATUSES.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => update.mutate({ status: s })}
              className={`flex-1 min-w-max rounded-md py-1 px-2 text-xs font-medium transition-colors ${
                lead.status === s
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
              }`}
            >
              {t(`statuses.${s}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Start col — details */}
        <div className="lg:col-span-1 space-y-4">
          {/* Agent */}
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">{t('assignedTo')}</p>
            <AgentAvatar agent={lead.assignedAgent} showName size="md" />
            {lead.team && (
              <p className="text-xs text-muted-foreground mt-1">{t('teamLabel', { name: lead.team.name })}</p>
            )}
          </div>

          {/* Requirements */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">{t('requirements')}</p>
            <Row icon={DollarSign} label={t('budget')}>
              {lead.budgetMin || lead.budgetMax ? (
                <span dir="ltr" className="tabular-nums">
                  {`${fmtAmount(lead.budgetMin)} – ${fmtAmount(lead.budgetMax)}`}
                </span>
              ) : (
                '—'
              )}
            </Row>
            <Row icon={BedDouble} label={t('fields.bedrooms')}>
              {lead.bedrooms != null ? formatNumber(lead.bedrooms) : '—'}
            </Row>
            <Row icon={Building2} label={t('fields.propertyType')}>{preferredTypeLabel}</Row>
            <Row icon={MapPin} label={t('fields.preferredLocation')}>{lead.preferredLocation ?? '—'}</Row>
            <Row icon={null} label={t('fields.purpose')}>{purposeLabel}</Row>
            <Row icon={null} label={t('fields.financing')}>{financingLabel}</Row>
          </div>

          {/* Source + Follow-up */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">{t('sourceAndTiming')}</p>
            <Row icon={null} label={t('source')}>{sourceLabel}</Row>
            {lead.campaign && <Row icon={null} label={t('campaign')}>{lead.campaign.name}</Row>}
            <Row icon={Calendar} label={t('followup')}>
              {lead.nextFollowupAt ? formatDateTime(lead.nextFollowupAt) : '—'}
            </Row>
            <Row icon={Calendar} label={t('lastContact')}>
              {lead.lastContactedAt ? formatDate(lead.lastContactedAt) : '—'}
            </Row>
          </div>

          {/* Tags */}
          {(lead.tags ?? []).length > 0 && (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">{t('tags')}</p>
              <div className="flex flex-wrap gap-1.5">
                {(lead.tags ?? []).map((tag) => (
                  <span key={tag} className="rounded-sm border border-border bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* End col — timeline + viewings + saved units */}
        <div className="lg:col-span-2 space-y-4">
          {/* Notes */}
          {lead.notes && (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">{t('notes')}</p>
              <p className="text-sm text-foreground whitespace-pre-wrap">{lead.notes}</p>
            </div>
          )}

          {/* Recent viewings */}
          {lead.viewings.length > 0 && (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">{t('viewings')}</p>
              <div className="space-y-2">
                {lead.viewings.map((v) => (
                  <div key={v.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-foreground">
                      {t('unitLine', { unit: v.unit.unitNumber, project: v.unit.project.name })}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-muted-foreground">
                        {formatDate(v.scheduledAt, { year: undefined })}
                      </span>
                      <StatusBadge value={v.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Saved units */}
          {lead.savedUnits.length > 0 && (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">{t('savedUnits')}</p>
              <div className="space-y-2">
                {lead.savedUnits.map(({ unit }) => (
                  <Link
                    key={unit.id}
                    href={`/units/${unit.id}`}
                    className="flex items-center justify-between gap-2 text-sm hover:bg-muted rounded p-1 -m-1 transition-colors"
                  >
                    <span className="text-foreground">
                      {t('unitLine', { unit: unit.unitNumber, project: unit.project.name })}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-muted-foreground tabular-nums">{fmtAmount(unit.price)}</span>
                      <StatusBadge value={unit.status} />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Timeline */}
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">{t('timeline')}</p>
            <LeadTimeline leadId={lead.id} activities={lead.activities} />
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <LeadFormDialog open={showEdit} onOpenChange={setShowEdit} lead={lead} />
      <ConfirmDialog
        open={showArchive}
        onOpenChange={setShowArchive}
        title={t('archiveConfirm')}
        description={t('archiveFullDesc')}
        confirmLabel={t('archive')}
        onConfirm={async () => { await archive.mutateAsync(); setShowArchive(false) }}
        loading={archive.isPending}
      />
    </div>
  )
}

function Row({
  icon: Icon, label, children,
}: {
  icon: React.ComponentType<{ className?: string }> | null
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
        {Icon && <Icon className="h-3 w-3" />}
        {label}
      </span>
      <span className="text-xs text-foreground text-end">{children}</span>
    </div>
  )
}
