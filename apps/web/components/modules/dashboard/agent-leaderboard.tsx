'use client'

import { useTranslations } from 'next-intl'
import { useAgentPerformance, type DateRange } from '@/lib/hooks/use-analytics'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { SectionHeader } from '@/components/ui/section-header'
import { cn, initials } from '@/lib/utils'
import { Trophy } from 'lucide-react'

const RANK_COLORS = ['text-amber-500', 'text-slate-400', 'text-amber-700']

export function AgentLeaderboard({ range }: { range: DateRange }) {
  const t = useTranslations('dashboard.leaderboard')
  const tErrors = useTranslations('errors')
  const tCommon = useTranslations('common')
  const { formatAmount, formatNumber } = useFormatters()
  const { data, isLoading, isError, refetch } = useAgentPerformance({ from: range.from, to: range.to })
  const agents = (data ?? []).slice(0, 8)

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <SectionHeader title={t('title')} subtitle={t('subtitle')} />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-muted animate-pulse" />
              <div className="flex-1 h-4 bg-muted animate-pulse rounded" />
              <div className="w-16 h-4 bg-muted animate-pulse rounded" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="h-40 flex flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-destructive">{tErrors('loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            {tCommon('retry')}
          </button>
        </div>
      ) : agents.length === 0 ? (
        <div className="h-40 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">{t('noData')}</p>
        </div>
      ) : (
        <div className="space-y-1">
          {agents.map((agent, i) => (
            <div
              key={agent.agentId}
              className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/50 transition-colors"
            >
              {/* Rank */}
              <div className={cn('w-5 text-center text-xs font-bold shrink-0 tabular-nums', RANK_COLORS[i] ?? 'text-muted-foreground')}>
                {i < 3 ? <Trophy size={13} className="mx-auto" aria-hidden="true" /> : formatNumber(i + 1)}
              </div>

              {/* Avatar */}
              <div className="w-7 h-7 rounded-full bg-indigo-600/20 flex items-center justify-center shrink-0">
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {initials(...agent.name.split(' ') as [string?, string?])}
                </span>
              </div>

              {/* Name */}
              <span className="flex-1 text-sm text-foreground truncate text-start">{agent.name}</span>

              {/* Stats */}
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-end hidden sm:block">
                  <p className="text-xs font-medium text-foreground tabular-nums">{formatNumber(agent.deals)}</p>
                  <p className="text-[10px] text-muted-foreground">{t('deals')}</p>
                </div>
                <div className="text-end">
                  <p className="text-xs font-medium text-foreground tabular-nums">{formatAmount(agent.revenue)}</p>
                  <p className="text-[10px] text-muted-foreground">{t('revenue')}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
