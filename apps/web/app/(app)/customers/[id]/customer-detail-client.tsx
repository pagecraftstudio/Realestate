'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Edit, Phone, MessageCircle, Mail, MapPin } from 'lucide-react'
import { useCustomer } from '@/lib/hooks/use-customers'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { StatusBadge } from '@/components/shared/status-badge'
import { PageHeader } from '@/components/shared/page-header'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { CustomerFormDialog } from '@/components/modules/customers/customer-form-dialog'
import { Button } from '@/components/ui/button'
import { PortalLinkCard } from '@/components/modules/customers/portal-link-card'
import { DocumentsSection } from '@/components/shared/documents-section'
import { getPipelineStageLabel } from '@/lib/contracts/pipeline-stages'

export function CustomerDetailClient({ id }: { id: string }) {
  const t = useTranslations('customers')
  const tLeads = useTranslations('leads')
  const tCommon = useTranslations('common')
  const { locale, formatAmount } = useFormatters()
  const [showEdit, setShowEdit] = useState(false)

  const { data: customer, isLoading, isError, refetch } = useCustomer(id)

  if (isLoading) return <div className="h-48 rounded-lg border border-border bg-muted animate-pulse" />

  if (isError) {
    return (
      <div className="space-y-4 max-w-4xl">
        <PageHeader
          title={t('detailTitle')}
          breadcrumbs={[
            { label: t('title'), href: '/customers' },
            { label: t('detailTitle') },
          ]}
        />
        <LoadErrorBanner onRetry={() => void refetch()} />
      </div>
    )
  }

  if (!customer) return <p className="text-sm text-muted-foreground">{t('notFound')}</p>

  return (
    <div className="space-y-5 max-w-5xl">
      <PageHeader
        title={customer.fullName}
        breadcrumbs={[
          { label: t('title'), href: '/customers' },
          { label: customer.fullName },
        ]}
        actions={
          <Button type="button" variant="outline" onClick={() => setShowEdit(true)}>
            <Edit className="h-4 w-4" aria-hidden="true" />
            {tCommon('edit')}
          </Button>
        }
      />

      {/* Contact strip */}
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            {customer.phone && (
              <a href={`tel:${customer.phone}`} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span dir="ltr" className="tabular-nums">{customer.phone}</span>
              </a>
            )}
            {customer.whatsapp && (
              <a
                href={`https://wa.me/${customer.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-success hover:underline"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {tLeads('whatsapp')}
              </a>
            )}
            {customer.email && (
              <a href={`mailto:${customer.email}`} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span dir="ltr">{customer.email}</span>
              </a>
            )}
            {(customer.city || customer.country) && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {[customer.city, customer.country].filter(Boolean).join(', ')}
              </span>
            )}
          </div>
          <AgentAvatar agent={customer.assignedAgent} showName size="md" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Details */}
        <div className="space-y-4">
          <div className="space-y-2.5 rounded-lg border border-border bg-card p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('details')}
            </h2>
            {customer.nationality && <InfoRow label={t('nationality')}>{customer.nationality}</InfoRow>}
            {customer.idNumber && (
              <InfoRow label={t('idNumber')}>
                <span dir="ltr" className="tabular-nums">{customer.idNumber}</span>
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
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t('fromLead')}
              </h2>
              <Link
                href={`/leads/${customer.lead.id}`}
                className="flex items-center justify-between gap-2 text-sm font-medium text-primary hover:underline"
              >
                <span>{t('viewOriginalLead')}</span>
                <StatusBadge value={customer.lead.status} />
              </Link>
            </div>
          )}
        </div>

        {/* Deals */}
        <div className="lg:col-span-2">
          <div className="rounded-lg border border-border bg-card p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('deals')}
            </h2>
            {customer.deals.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('noDealsYet')}</p>
            ) : (
              <div className="space-y-2">
                {customer.deals.map((d) => (
                  <Link
                    key={d.id}
                    href={`/deals/${d.id}`}
                    className="flex items-center justify-between gap-2 rounded-md border border-border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {t('unitLine', { unit: d.unit.unitNumber, project: d.unit.project.name })}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {getPipelineStageLabel(d.pipelineStage, locale)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-medium text-foreground tabular-nums">
                        {formatAmount(d.netSaleValue)}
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

      <DocumentsSection type="CUSTOMER" id={id} />
      <PortalLinkCard customerId={id} />

      <CustomerFormDialog open={showEdit} onOpenChange={setShowEdit} customer={customer} />
    </div>
  )
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-end text-xs font-medium text-foreground">{children}</span>
    </div>
  )
}
