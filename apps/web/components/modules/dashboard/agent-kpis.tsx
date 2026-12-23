'use client'

import { useTranslations } from 'next-intl'
import {
  Users, Eye, Handshake, AlertTriangle, CalendarDays, BadgeDollarSign,
} from 'lucide-react'
import { StatCard } from '@/components/ui/stat-card'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { AgentDashboard } from '@/lib/hooks/use-analytics'

export function AgentKpiGrid({
  data, loading,
}: { data?: AgentDashboard; loading: boolean }) {
  const tKpis = useTranslations('dashboard.kpis')
  const { formatAmount, formatNumber } = useFormatters()

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      <StatCard
        label={tKpis('myLeads')}
        value={data?.leads.total ?? 0}
        sub={tKpis('newCount', { count: formatNumber(data?.leads.new ?? 0) })}
        icon={Users}
        accent="indigo"
        loading={loading}
      />
      <StatCard
        label={tKpis('dueToday')}
        value={data?.leads.dueToday ?? 0}
        sub={tKpis('followUps')}
        icon={CalendarDays}
        accent={data?.leads.dueToday ? 'amber' : 'default'}
        loading={loading}
      />
      <StatCard
        label={tKpis('overdue')}
        value={data?.leads.overdueFollowups ?? 0}
        sub={tKpis('followUps')}
        icon={AlertTriangle}
        accent={data?.leads.overdueFollowups ? 'red' : 'default'}
        loading={loading}
      />
      <StatCard
        label={tKpis('viewingsToday')}
        value={data?.viewings.today ?? 0}
        sub={tKpis('upcomingCount', { count: formatNumber(data?.viewings.upcoming ?? 0) })}
        icon={Eye}
        accent="indigo"
        loading={loading}
      />
      <StatCard
        label={tKpis('activeDeals')}
        value={data?.deals.active ?? 0}
        sub={tKpis('closedCount', { count: formatNumber(data?.deals.closed ?? 0) })}
        icon={Handshake}
        accent="green"
        loading={loading}
      />
      <StatCard
        label={tKpis('myCommission')}
        value={formatAmount(data?.commission.total ?? 0)}
        sub={tKpis('totalEarned')}
        icon={BadgeDollarSign}
        accent="green"
        loading={loading}
      />
    </div>
  )
}
