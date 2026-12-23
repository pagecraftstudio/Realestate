'use client'
import { useTranslations } from 'next-intl'
import { AlertCircle } from 'lucide-react'
import { usePipeline } from '@/lib/hooks/use-pipeline'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { PipelineBoard } from '@/components/modules/pipeline/pipeline-board'

export function PipelineClient() {
  const t = useTranslations('pipeline')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { formatAmount } = useFormatters()

  const { data, isLoading, isError, refetch } = usePipeline()
  const deals = data?.data ?? []

  const totalValue = deals.reduce((sum, d) => sum + Number(d.dealValue), 0)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">{t('title')}</h1>
          {deals.length > 0 && (
            <p className="text-sm text-muted-foreground mt-0.5 tabular-nums">
              {t('summary', {
                count: deals.length,
                amount: formatAmount(totalValue),
              })}
            </p>
          )}
        </div>
      </div>

      {isError && (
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
      )}

      {isLoading ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex-shrink-0 w-64 h-64 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : !isError ? (
        <PipelineBoard deals={deals} />
      ) : null}
    </div>
  )
}
