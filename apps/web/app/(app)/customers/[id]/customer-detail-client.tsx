'use client'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { AlertCircle, ArrowLeft, Phone, MessageCircle, Mail, MapPin } from 'lucide-react'
import { useCustomer } from '@/lib/hooks/use-customers'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { StatusBadge } from '@/components/shared/status-badge'
import { getPipelineStageLabel } from '@/lib/contracts/pipeline-stages'

export function CustomerDetailClient({ id }: { id: string }) {
  const t = useTranslations('customers')
  const tLeads = useTranslations('leads')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { locale, formatAmount } = useFormatters()

  const { data: customer, isLoading, isError, refetch } = useCustomer(id)

  if (isLoading) return <div className="h-48 rounded-lg bg-muted animate-pulse" />

  if (isError) {
    return (
      <div className="space-y-4 max-w-4xl">
        <Link href="/customers" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('backToCustomers')}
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

  if (!customer) return <p className="text-muted-foreground">{t('notFound')}</p>

  return (
    <div className="space-y-5 max-w-4xl">
      <Link href="/customers" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('backToCustomers')}
      </Link>

      {/* Header */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-xl font-semibold text-foreground">{customer.fullName}</h1>
            <div className="flex items-center gap-3 mt-2 flex-wrap text-sm text-muted-foreground">
              {customer.phone && (
                <a href={`tel:${customer.phone}`} className="flex items-center gap-1 hover:text-foreground">
                  <Phone className="h-4 w-4" />
                  <span dir="ltr">{customer.phone}</span>
                </a>
              )}
              {customer.whatsapp && (
                <a
                  href={`https://wa.me/${customer.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-green-600 hover:text-green-700"
                >
                  <MessageCircle className="h-4 w-4" /> {tLeads('whatsapp')}
                </a>
              )}
              {customer.email && (
                <a href={`mailto:${customer.email}`} className="flex items-center gap-1 hover:text-foreground">
                  <Mail className="h-4 w-4" />
                  <span dir="ltr">{customer.email}</span>
                </a>
              )}
              {(customer.city || customer.country) && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {[customer.city, customer.country].filter(Boolean).join(', ')}
                </span>
              )}
            </div>
          </div>
          <AgentAvatar agent={customer.assignedAgent} showName size="md" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Info */}
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-4 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">{t('details')}</p>
            {customer.nationality && <InfoRow label={t('nationality')}>{customer.nationality}</InfoRow>}
            {customer.idNumber && (
              <InfoRow label={t('idNumber')}>
                <span dir="ltr">{customer.idNumber}</span>
              </InfoRow>
            )}
            {customer.address && <InfoRow label={t('address')}>{customer.address}</InfoRow>}
            {(customer.budgetMin || customer.budgetMax) && (
              <InfoRow label={t('budget')}>
                <span dir="ltr" className="tabular-nums">
                  {formatAmount(customer.budgetMin)} – {formatAmount(customer.budgetMax)}
                </span>
              </InfoRow>
            )}
          </div>
          {customer.lead && (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">{t('fromLead')}</p>
              <Link href={`/leads/${customer.lead.id}`} className="text-sm text-indigo-600 hover:underline flex items-center gap-2">
                {t('viewOriginalLead')}
                <StatusBadge value={customer.lead.status} />
              </Link>
            </div>
          )}
        </div>

        {/* Deals */}
        <div className="lg:col-span-2">
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">{t('deals')}</p>
            {customer.deals.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('noDealsYet')}</p>
            ) : (
              <div className="space-y-2">
                {customer.deals.map((d) => (
                  <Link
                    key={d.id}
                    href={`/deals/${d.id}`}
                    className="flex items-center justify-between gap-2 p-3 rounded-md border border-border hover:bg-muted transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {t('unitLine', { unit: d.unit.unitNumber, project: d.unit.project.name })}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {getPipelineStageLabel(d.pipelineStage, locale)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-medium text-foreground tabular-nums">
                        {formatAmount(d.dealValue)}
                      </span>
                      <StatusBadge value={d.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs text-foreground text-end">{children}</span>
    </div>
  )
}
