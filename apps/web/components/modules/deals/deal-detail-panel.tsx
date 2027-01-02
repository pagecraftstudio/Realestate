'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { CheckCircle, Clock, AlertCircle, CreditCard, BadgeDollarSign } from 'lucide-react'
import { useCan } from '@/lib/hooks/use-can'
import { useDeal, useUpdateDealStage } from '@/lib/hooks/use-deals'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  DataTableBody,
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  LoadErrorBanner,
} from '@/components/shared/data-table'
import { downloadDocx } from '@/lib/hooks/use-templates'
import { DocumentsSection } from '@/components/shared/documents-section'
import { ChargesSection } from '@/components/modules/deals/charges-section'
import { LeaseSection } from '@/components/modules/deals/lease-section'
import { OwnerRequests } from '@/components/modules/deals/owner-requests'
import { TransferSection } from '@/components/modules/deals/transfer-section'
import { HandoverSection } from '@/components/modules/deals/handover-section'
import { CancelAndRefunds } from '@/components/modules/deals/cancel-and-refunds'
import { PendingReschedules, RescheduleButton } from '@/components/modules/installments/reschedules'
import { PaymentPlanForm } from '@/components/modules/deals/payment-plan-form'
import { RecordPaymentDialog } from '@/components/modules/payments/record-payment-dialog'
import type { InstallmentStatus } from '@/lib/types-20c'
import {
  PIPELINE_STAGES,
  getPipelineStageLabel,
} from '@/lib/contracts/pipeline-stages'
import { useFormatters } from '@/lib/hooks/use-formatters'

const INSTALLMENT_ICONS: Record<InstallmentStatus, React.ReactNode> = {
  UPCOMING: <Clock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />,
  DUE:     <AlertCircle className="h-3.5 w-3.5 text-warning" aria-hidden="true" />,
  OVERDUE: <AlertCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />,
  PAID:    <CheckCircle className="h-3.5 w-3.5 text-success" aria-hidden="true" />,
  PARTIALLY_PAID: <Clock className="h-3.5 w-3.5 text-warning" aria-hidden="true" />,
  CANCELLED: <CheckCircle className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />,
}

const INSTALLMENT_ROW: Record<InstallmentStatus, string> = {
  UPCOMING: '',
  PARTIALLY_PAID: '',
  DUE:     'bg-warning/5',
  OVERDUE: 'bg-destructive/5',
  PAID:    'opacity-65',
  CANCELLED: 'opacity-55',
}

const KNOWN_UNIT_TYPES = new Set([
  'APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE',
  'STUDIO', 'OFFICE', 'SHOP', 'WAREHOUSE', 'LAND_PLOT', 'OTHER',
])
const KNOWN_FREQUENCIES = new Set(['MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'ANNUAL', 'ONE_TIME', 'CUSTOM'])
const KNOWN_INSTALLMENT_STATUSES = new Set(['UPCOMING', 'DUE', 'PARTIALLY_PAID', 'OVERDUE', 'PAID', 'CANCELLED'])
const KNOWN_PAYMENT_METHODS = new Set(['CASH', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER'])

interface Props {
  dealId: string
}

export function DealDetailPanel({ dealId }: Props) {
  const t = useTranslations('deals')
  const tUnits = useTranslations('units')
  const tPayments = useTranslations('payments')
  const tInstallments = useTranslations('installments')
  const tCommon = useTranslations('common')
  const { locale, formatAmount, formatDate, formatArea, formatNumber, formatPercent } = useFormatters()

  const { data: deal, isLoading, isError, refetch } = useDeal(dealId)
  const updateStage = useUpdateDealStage(dealId)
  const { can } = useCan()
  const [payInstallmentId, setPayInstallmentId] = useState<string | null>(null)

  if (isLoading) {
    return (
      <div className="h-64 rounded-lg border border-border bg-muted animate-pulse" />
    )
  }

  if (isError) {
    return <LoadErrorBanner onRetry={() => void refetch()} />
  }

  if (!deal) return null

  const totalPaid = deal.payments.filter((p) => p.status === 'COMPLETED').reduce((s, p) => s + Number(p.amount), 0)
  const totalDue = Number(deal.netSaleValue)
  const paidPct = totalDue > 0 ? Math.min(100, Math.round((totalPaid / totalDue) * 100)) : 0

  const unitTypeLabel = KNOWN_UNIT_TYPES.has(deal.unit.unitType)
    ? tUnits(`types.${deal.unit.unitType}`)
    : deal.unit.unitType.replace(/_/g, ' ')

  return (
    <div className="space-y-5">
      {/* Summary card */}
      <div className="space-y-5 rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">{t('customer')}</p>
            <p className="text-lg font-semibold text-foreground">{deal.customer.fullName}</p>
            <p className="text-sm text-muted-foreground tabular-nums" dir="ltr">{deal.customer.phone}</p>
          </div>
          <div className="text-end tabular-nums">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">{t('value')}</p>
            <p className="text-2xl font-semibold text-foreground">
              {formatAmount(deal.netSaleValue)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">{t('unit')}</p>
            <p className="font-medium text-foreground">
              {t('unitFullLine', { unit: deal.unit.unitNumber, project: deal.unit.project.name })}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t('typeArea')}</p>
            <p className="font-medium text-foreground tabular-nums">
              {unitTypeLabel} · {deal.unit.area ? formatArea(deal.unit.area) : '—'}
            </p>
          </div>
          {deal.agent && (
            <div>
              <p className="mb-1 text-xs text-muted-foreground">{t('agent')}</p>
              <AgentAvatar agent={deal.agent} size="sm" />
            </div>
          )}
          <div>
            <p className="text-xs text-muted-foreground">{tCommon('createdAt')}</p>
            <p className="font-medium text-foreground tabular-nums">{formatDate(deal.createdAt)}</p>
          </div>
        </div>

        {/* Pipeline stage selector */}
        <div className="border-t border-border pt-4">
          <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">{t('pipelineStage')}</p>
          <div className="flex flex-wrap gap-1.5">
            {PIPELINE_STAGES.map((stage) => (
              <button
                type="button"
                key={stage}
                disabled={updateStage.isPending}
                onClick={() => updateStage.mutate(stage)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  deal.pipelineStage === stage
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-muted text-muted-foreground hover:bg-secondary hover:text-secondary-foreground'
                }`}
              >
                {getPipelineStageLabel(stage, locale)}
              </button>
            ))}
          </div>
        </div>

        {/* Payment progress bar */}
        <div className="border-t border-border pt-4">
          <div className="mb-1.5 flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>{t('paymentProgress')}</span>
            <span className="font-medium text-foreground">
              {formatAmount(totalPaid)} / {formatAmount(totalDue)} ({formatPercent(paidPct, { maximumFractionDigits: 0 })})
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-success transition-all"
              style={{ width: `${paidPct}%` }}
            />
          </div>
        </div>
      </div>

      <PaymentPlanForm deal={deal} />

      {/* Payment Plan */}
      {deal.paymentPlan && (
        <Section title={t('paymentPlan')} icon={<BadgeDollarSign className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}>
          <div className="grid grid-cols-1 gap-3 text-sm tabular-nums sm:grid-cols-3">
            <Kv label={t('total')} value={formatAmount(deal.paymentPlan.totalAmount)} />
            <Kv
              label={t('downPayment')}
              value={`${formatAmount(deal.paymentPlan.downPayment)} (${formatPercent(deal.paymentPlan.downPaymentPct, { maximumFractionDigits: 1 })})`}
            />
            <Kv
              label={t('installmentsLabel')}
              value={t('installmentsSummary', {
                count: formatNumber(deal.paymentPlan.installmentCount),
                frequency: KNOWN_FREQUENCIES.has(deal.paymentPlan.frequency)
                  ? t(`frequencies.${deal.paymentPlan.frequency}`)
                  : deal.paymentPlan.frequency,
              })}
            />
          </div>
        </Section>
      )}

      {/* Installments */}
      {deal.installments.length > 0 && (
        <Section title={t('installmentsTitle')} icon={<Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}>
          <DataTableCard>
            <DataTableHead>
              <tr>
                <DataTableHeaderCell>{t('installmentNumber')}</DataTableHeaderCell>
                <DataTableHeaderCell>{t('dueDate')}</DataTableHeaderCell>
                <DataTableHeaderCell align="end">{t('amount')}</DataTableHeaderCell>
                <DataTableHeaderCell>{t('status')}</DataTableHeaderCell>
                <DataTableHeaderCell align="end">
                  <span className="sr-only">{tCommon('actions')}</span>
                </DataTableHeaderCell>
              </tr>
            </DataTableHead>
            <DataTableBody>
              {deal.installments.map((inst) => {
                const statusLabel = KNOWN_INSTALLMENT_STATUSES.has(inst.status)
                  ? tInstallments(`statuses.${inst.status}`)
                  : inst.status
                return (
                  <tr key={inst.id} className={`${INSTALLMENT_ROW[inst.status]} transition-colors`}>
                    <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
                      {formatNumber(inst.installmentNumber)}
                    </td>
                    <td className="px-4 py-2.5 text-foreground tabular-nums">
                      {formatDate(inst.dueDate)}
                    </td>
                    <td className="px-4 py-2.5 text-end font-medium text-foreground tabular-nums">
                      {formatAmount(inst.amount)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
                        {INSTALLMENT_ICONS[inst.status]}
                        {statusLabel}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-end">
                      {inst.status !== 'PAID' && inst.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          onClick={() => setPayInstallmentId(inst.id)}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          {t('pay')}
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </DataTableBody>
          </DataTableCard>
        </Section>
      )}

      <PendingReschedules dealId={dealId} />
      <RescheduleButton dealId={dealId} installments={deal.installments} />
      <CancelAndRefunds deal={deal} />
      {deal.status !== 'CANCELLED' && <HandoverSection dealId={dealId} />}
      <OwnerRequests dealId={dealId} cancelled={deal.status === 'CANCELLED'} />
      <TransferSection dealId={dealId} />
      <LeaseSection dealId={dealId} cancelled={deal.status === 'CANCELLED'} />
      <ChargesSection dealId={dealId} cancelled={deal.status === 'CANCELLED'} />
      <DocumentsSection type="DEAL" id={dealId} />

      <Link href={`/print/statement/${dealId}`} target="_blank" className="inline-flex min-h-8 items-center text-sm font-medium text-primary underline-offset-4 hover:underline">
        {t('statement')}
      </Link>
      {deal.status !== 'CANCELLED' && (
        <button
          type="button"
          className="inline-flex min-h-8 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
          onClick={async () => { const problem = await downloadDocx(`/api/v1/templates/contract/fill/${dealId}`, `contract-${deal.dealNumber}.docx`); if (problem) alert(problem) }}
        >
          {t('contractFile')}
        </button>
      )}

      {/* Payment history */}
      {deal.payments.length > 0 && (
        <Section title={t('paymentHistory')} icon={<CreditCard className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}>
          <div className="space-y-2">
            {deal.payments.map((p) => {
              const methodLabel = KNOWN_PAYMENT_METHODS.has(p.method)
                ? tPayments(`methods.${p.method}`)
                : p.method
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground tabular-nums">
                      {formatAmount(p.amount)}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {methodLabel} · {formatDate(p.paidAt)}
                      {p.status !== 'COMPLETED' && ` · ${tPayments('notCounted')}`}
                    </p>
                  </div>
                  {p.status === 'COMPLETED' && can('payments', 'manage') && (
                    <Link href={`/print/receipt/${p.id}`} target="_blank" className="text-xs font-medium text-primary hover:underline">
                      {tPayments('printReceipt')}
                    </Link>
                  )}
                  {p.receiptUrl && (
                    <a
                      href={p.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      {t('receipt')}
                    </a>
                  )}
                </div>
              )
            })}
          </div>
        </Section>
      )}

      {/* Commission */}
      {deal.commission && (
        <Section title={t('commissionTitle')} icon={<BadgeDollarSign className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-8 text-sm tabular-nums">
              <Kv
                label={t('agent')}
                value={`${formatAmount(deal.commission.agentAmount)} (${formatPercent(deal.commission.agentRate, { maximumFractionDigits: 1 })})`}
              />
              {deal.commission.managerAmount && (
                <Kv
                  label={t('manager')}
                  value={`${formatAmount(deal.commission.managerAmount)} (${formatPercent(deal.commission.managerRate, { maximumFractionDigits: 1 })})`}
                />
              )}
              <Kv label={t('total')} value={formatAmount(deal.commission.totalAmount)} />
            </div>
            <StatusBadge value={deal.commission.status} />
          </div>
        </Section>
      )}

      {payInstallmentId && (
        <RecordPaymentDialog
          dealId={dealId}
          installmentId={payInstallmentId}
          defaultAmount={Number(deal.installments.find((i) => i.id === payInstallmentId)?.remainingAmount)}
          onClose={() => setPayInstallmentId(null)}
        />
      )}
    </div>
  )
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        {icon}
        {title}
      </h3>
      {children}
    </div>
  )
}

function Kv({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium text-foreground">{value}</p>
    </div>
  )
}
