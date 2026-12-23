'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  Users, Handshake, TrendingUp, Building2,
  CreditCard, AlertCircle, GitBranch, Eye,
} from 'lucide-react'
import { useAuthStore } from '@/stores/auth.store'
import { useDashboardKpis, last30Days, type DateRange } from '@/lib/hooks/use-analytics'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { StatCard } from '@/components/ui/stat-card'
import { DateRangeTabs } from '@/components/ui/date-range-tabs'
import { RevenueChart } from '@/components/modules/dashboard/revenue-chart'
import { SalesFunnelWidget } from '@/components/modules/dashboard/sales-funnel'
import { LeadSourcesWidget } from '@/components/modules/dashboard/lead-sources'
import { AgentLeaderboard } from '@/components/modules/dashboard/agent-leaderboard'
import { PipelineWidget } from '@/components/modules/dashboard/pipeline-widget'
import { AgentKpiGrid } from '@/components/modules/dashboard/agent-kpis'

// ─── Admin / Manager view ─────────────────────────────────────────────────────

function AdminDashboard({ range }: { range: DateRange }) {
  const tKpis = useTranslations('dashboard.kpis')
  const tErrors = useTranslations('errors')
  const tCommon = useTranslations('common')
  const { formatAmount, formatNumber, formatPercent } = useFormatters()
  const { data, isLoading, isError, refetch } = useDashboardKpis({ from: range.from, to: range.to })

  return (
    <div className="space-y-6">
      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>{tErrors('loadFailed')}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-md border border-destructive/40 px-2.5 py-1 text-xs font-medium hover:bg-destructive/10"
          >
            {tCommon('retry')}
          </button>
        </div>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={tKpis('totalLeads')}
          value={data?.leads.total ?? 0}
          sub={tKpis('qualifiedCount', { count: formatNumber(data?.leads.qualified ?? 0) })}
          icon={Users}
          accent="indigo"
          loading={isLoading}
        />
        <StatCard
          label={tKpis('dealsClosed')}
          value={data?.deals.closed ?? 0}
          sub={tKpis('conversionRate', { rate: formatPercent(data?.deals.conversionRate ?? 0) })}
          icon={Handshake}
          accent="green"
          loading={isLoading}
        />
        <StatCard
          label={tKpis('revenue')}
          value={formatAmount(data?.deals.totalRevenue ?? 0)}
          sub={tKpis('avgDeal', { amount: formatAmount(data?.deals.avgDealValue ?? 0) })}
          icon={TrendingUp}
          accent="green"
          loading={isLoading}
        />
        <StatCard
          label={tKpis('pipelineValue')}
          value={formatAmount(data?.pipeline.value ?? 0)}
          sub={tKpis('activeDealsCount', { count: formatNumber(data?.pipeline.dealCount ?? 0) })}
          icon={GitBranch}
          accent="indigo"
          loading={isLoading}
        />
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={tKpis('viewings')}
          value={data?.viewings.scheduled ?? 0}
          sub={tKpis('completedCount', { count: formatNumber(data?.viewings.completed ?? 0) })}
          icon={Eye}
          loading={isLoading}
        />
        <StatCard
          label={tKpis('activeReservations')}
          value={data?.reservations.active ?? 0}
          icon={Building2}
          loading={isLoading}
        />
        <StatCard
          label={tKpis('overdueInstallments')}
          value={data?.installments.overdueCount ?? 0}
          sub={formatAmount(data?.installments.overdueAmount ?? 0)}
          icon={AlertCircle}
          accent={data?.installments.overdueCount ? 'red' : 'default'}
          loading={isLoading}
        />
        <StatCard
          label={tKpis('paymentsCollected')}
          value={formatAmount(data?.deals.totalPaymentsCollected ?? 0)}
          icon={CreditCard}
          accent="green"
          loading={isLoading}
        />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <RevenueChart range={range} />
        </div>
        <SalesFunnelWidget range={range} />
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <LeadSourcesWidget range={range} />
        <div className="lg:col-span-2">
          <AgentLeaderboard range={range} />
        </div>
      </div>

      {/* Pipeline */}
      <PipelineWidget />
    </div>
  )
}

// ─── Agent view ───────────────────────────────────────────────────────────────

function AgentDashboard({ range }: { range: DateRange }) {
  const tErrors = useTranslations('errors')
  const tCommon = useTranslations('common')
  const { data, isLoading, isError, refetch } = useDashboardKpis({ from: range.from, to: range.to })

  return (
    <div className="space-y-6">
      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>{tErrors('loadFailed')}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-md border border-destructive/40 px-2.5 py-1 text-xs font-medium hover:bg-destructive/10"
          >
            {tCommon('retry')}
          </button>
        </div>
      )}
      <AgentKpiGrid data={data as any} loading={isLoading} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <RevenueChart range={range} />
        <SalesFunnelWidget range={range} />
      </div>
    </div>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export function DashboardClient() {
  const t = useTranslations('dashboard')
  const user  = useAuthStore((s) => s.user)
  const [range, setRange] = useState<DateRange>(last30Days())

  const isAgent = user?.role === 'SALES_AGENT'

  const hour = new Date().getHours()
  const greetingText = hour < 12
    ? t('greetingMorning')
    : hour < 18
      ? t('greetingAfternoon')
      : t('greetingEvening')

  const name = user?.profile?.firstName ?? user?.email?.split('@')[0] ?? ''
  const titleText = name
    ? t('greetingNamed', { greeting: greetingText, name })
    : greetingText

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {titleText}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {isAgent ? t('agentSubtitle') : t('orgSubtitle')}
          </p>
        </div>
        <DateRangeTabs value={range} onChange={setRange} />
      </div>

      {/* Role-aware dashboard */}
      {isAgent
        ? <AgentDashboard range={range} />
        : <AdminDashboard range={range} />}
    </div>
  )
}
