'use client'
import { useState, useRef } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { ArrowLeftRight, Check, KanbanSquare } from 'lucide-react'
import { useMoveDeal } from '@/lib/hooks/use-pipeline'
import { useFormatters } from '@/lib/hooks/use-formatters'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/shared/empty-state'
import {
  PIPELINE_STAGES,
  getPipelineStageLabel,
  isPipelineStage,
  type PipelineStage,
} from '@/lib/contracts/pipeline-stages'
import { cn } from '@/lib/utils'
import type { Deal } from '@/lib/types'

interface Props { deals: Deal[] }

export function PipelineBoard({ deals }: Props) {
  const t = useTranslations('pipeline')
  const { locale, formatAmount, formatNumber } = useFormatters()

  const moveDeal = useMoveDeal()
  const [dragging, setDragging] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<PipelineStage | null>(null)
  const [moveError, setMoveError] = useState(false)
  const dragId = useRef<string | null>(null)

  if (deals.length === 0) {
    return (
      <EmptyState
        icon={KanbanSquare}
        title={t('emptyTitle')}
        description={t('emptyDesc')}
      />
    )
  }

  // Group deals strictly by canonical backend PipelineStage values.
  // Any unexpected legacy value is preserved safely in a separate bucket rather than guessed.
  const byStage = new Map<PipelineStage, Deal[]>()
  PIPELINE_STAGES.forEach((stage) => byStage.set(stage, []))
  const unrecognized: Deal[] = []

  deals.forEach((d) => {
    if (isPipelineStage(d.pipelineStage)) {
      byStage.get(d.pipelineStage)!.push(d)
    } else if (!d.pipelineStage) {
      byStage.get('NEW_LEAD')!.push(d)
    } else {
      unrecognized.push(d)
    }
  })

  const stageTotals = new Map(
    PIPELINE_STAGES.map((stage) => [
      stage,
      (byStage.get(stage) ?? []).reduce((sum, d) => sum + Number(d.netSaleValue), 0),
    ]),
  )

  function handleMove(deal: Deal, targetStage: PipelineStage) {
    if (deal.pipelineStage === targetStage) return
    setMoveError(false)
    moveDeal.mutate(
      { id: deal.id, pipelineStage: targetStage },
      { onError: () => setMoveError(true) },
    )
  }

  return (
    <div className="space-y-3">
      {unrecognized.length > 0 && (
        <div className="rounded-md border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-foreground">
          {t('unrecognizedWarning', { count: unrecognized.length })}
        </div>
      )}
      {moveError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {t('moveError')}
        </div>
      )}
      <div className="flex min-h-[60vh] gap-3 overflow-x-auto pb-4">
        {PIPELINE_STAGES.map((stageKey) => {
          const stageLabel = getPipelineStageLabel(stageKey, locale)
          const stageDeals = byStage.get(stageKey) ?? []
          const isOver = overStage === stageKey
          const total = stageTotals.get(stageKey) ?? 0

          return (
            <section
              key={stageKey}
              aria-label={stageLabel}
              className={cn(
                'flex w-64 shrink-0 flex-col gap-2 rounded-lg border bg-muted/40 p-3 transition-colors',
                isOver ? 'border-accent bg-accent/10' : 'border-border',
              )}
              onDragOver={(e) => { e.preventDefault(); setOverStage(stageKey) }}
              onDragLeave={() => setOverStage(null)}
              onDrop={(e) => {
                e.preventDefault()
                setOverStage(null)
                if (dragId.current) {
                  const deal = deals.find((d) => d.id === dragId.current)
                  if (deal) handleMove(deal, stageKey)
                }
              }}
            >
              {/* Column header */}
              <div className="flex items-start justify-between gap-2 px-0.5 pb-1">
                <div className="min-w-0">
                  <h2 className="truncate text-xs font-semibold text-foreground">{stageLabel}</h2>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    {t('dealsCount', { count: stageDeals.length })}
                    {total > 0 && ` · ${formatAmount(total)}`}
                  </p>
                </div>
                <span className="shrink-0 rounded-sm border border-border bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                  {formatNumber(stageDeals.length)}
                </span>
              </div>

              {/* Deal cards */}
              <div className="flex flex-1 flex-col gap-2">
                {stageDeals.map((deal) => (
                  <article
                    key={deal.id}
                    draggable
                    onDragStart={() => { setDragging(deal.id); dragId.current = deal.id }}
                    onDragEnd={() => { setDragging(null); dragId.current = null }}
                    className={cn(
                      'rounded-md border border-border bg-card p-3 transition-colors hover:border-accent/60',
                      'cursor-grab active:cursor-grabbing',
                      dragging === deal.id && 'opacity-40',
                    )}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <Link
                        href={`/deals/${deal.id}`}
                        onClick={(e: React.MouseEvent<HTMLAnchorElement>) => e.stopPropagation()}
                        className="min-w-0 flex-1 text-xs font-semibold text-foreground transition-colors hover:text-accent"
                      >
                        <span className="block truncate">{deal.customer.fullName}</span>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={t('moveDealAria', { name: deal.customer.fullName })}
                            onClick={(e) => e.stopPropagation()}
                            className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="max-h-72 overflow-y-auto">
                          <DropdownMenuLabel>{t('moveToStage')}</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          {PIPELINE_STAGES.map((target) => {
                            const isCurrent = deal.pipelineStage === target
                            return (
                              <DropdownMenuItem
                                key={target}
                                disabled={isCurrent || moveDeal.isPending}
                                onSelect={() => handleMove(deal, target)}
                                className="justify-between text-xs"
                              >
                                <span>{getPipelineStageLabel(target, locale)}</span>
                                {isCurrent && <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
                              </DropdownMenuItem>
                            )
                          })}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-muted-foreground">
                      {t('unitLine', { unit: deal.unit.unitNumber, project: deal.unit.project.name })}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/60 pt-2">
                      <span className="text-xs font-semibold text-foreground tabular-nums">
                        {formatAmount(deal.netSaleValue)}
                      </span>
                      {deal.agent?.profile && (
                        <span className="truncate text-[10px] text-muted-foreground">
                          {deal.agent.profile.firstName} {deal.agent.profile.lastName?.charAt(0)}.
                        </span>
                      )}
                    </div>
                  </article>
                ))}

                {stageDeals.length === 0 && (
                  <div className="flex min-h-[80px] flex-1 items-center justify-center rounded-md border border-dashed border-border">
                    <p className="text-xs text-muted-foreground">{t('dropHere')}</p>
                  </div>
                )}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
