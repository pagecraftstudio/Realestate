'use client'
import { useState, useRef } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useMoveDeal } from '@/lib/hooks/use-pipeline'
import { useFormatters } from '@/lib/hooks/use-formatters'
import {
  PIPELINE_STAGES,
  getPipelineStageLabel,
  isPipelineStage,
  type PipelineStage,
} from '@/lib/contracts/pipeline-stages'
import type { Deal } from '@/lib/types'

interface Props { deals: Deal[] }

export function PipelineBoard({ deals }: Props) {
  const t = useTranslations('pipeline')
  const { locale, formatAmount, formatNumber } = useFormatters()

  const moveDeal = useMoveDeal()
  const [dragging, setDragging] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<PipelineStage | null>(null)
  const dragId = useRef<string | null>(null)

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
      (byStage.get(stage) ?? []).reduce((sum, d) => sum + Number(d.dealValue), 0),
    ]),
  )

  return (
    <div className="space-y-3">
      {unrecognized.length > 0 && (
        <div className="rounded-md border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-foreground">
          {t('unrecognizedWarning', { count: unrecognized.length })}
        </div>
      )}
      <div className="flex gap-3 overflow-x-auto pb-4 min-h-[60vh]">
        {PIPELINE_STAGES.map((stageKey) => {
          const stageLabel = getPipelineStageLabel(stageKey, locale)
          const stageDeals = byStage.get(stageKey) ?? []
          const isOver = overStage === stageKey
          const total = stageTotals.get(stageKey) ?? 0

          return (
            <div
              key={stageKey}
              className={`flex-shrink-0 w-64 rounded-lg border bg-muted/40 p-3 flex flex-col gap-2 transition-colors ${
                isOver ? 'border-accent bg-accent/10' : 'border-border'
              }`}
              onDragOver={(e) => { e.preventDefault(); setOverStage(stageKey) }}
              onDragLeave={() => setOverStage(null)}
              onDrop={(e) => {
                e.preventDefault()
                setOverStage(null)
                if (dragId.current) {
                  const deal = deals.find((d) => d.id === dragId.current)
                  if (deal && deal.pipelineStage !== stageKey) {
                    moveDeal.mutate({ id: dragId.current, pipelineStage: stageKey })
                  }
                }
              }}
            >
              {/* Column header */}
              <div className="flex items-center justify-between px-1">
                <div>
                  <p className="text-xs font-semibold text-foreground">{stageLabel}</p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {t('dealsCount', { count: stageDeals.length })}
                    {total > 0 && ` · ${formatAmount(total)}`}
                  </p>
                </div>
                <span className="rounded-sm border border-border bg-surface px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                  {formatNumber(stageDeals.length)}
                </span>
              </div>

              {/* Deal cards */}
              <div className="flex flex-col gap-2 flex-1">
                {stageDeals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={() => { setDragging(deal.id); dragId.current = deal.id }}
                    onDragEnd={() => { setDragging(null); dragId.current = null }}
                    className={`rounded-md border border-border bg-card p-3 cursor-grab active:cursor-grabbing transition-opacity ${
                      dragging === deal.id ? 'opacity-40' : 'opacity-100'
                    }`}
                  >
                    <Link href={`/deals/${deal.id}`} onClick={(e: React.MouseEvent<HTMLAnchorElement>) => e.stopPropagation()}>
                      <p className="text-xs font-semibold text-foreground hover:text-accent transition-colors">
                        {deal.customer.fullName}
                      </p>
                    </Link>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {t('unitLine', { unit: deal.unit.unitNumber, project: deal.unit.project.name })}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground tabular-nums">
                        {formatAmount(deal.dealValue)}
                      </span>
                      {deal.agent?.profile && (
                        <span className="text-[10px] text-muted-foreground">
                          {deal.agent.profile.firstName} {deal.agent.profile.lastName?.charAt(0)}.
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {stageDeals.length === 0 && (
                  <div className="flex-1 rounded-md border border-dashed border-border flex items-center justify-center min-h-[80px]">
                    <p className="text-xs text-muted-foreground">{t('dropHere')}</p>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
