'use client'
import { useTranslations } from 'next-intl'
import { usePipeline } from '@/lib/hooks/use-pipeline'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { PipelineBoard } from '@/components/modules/pipeline/pipeline-board'
import { PageHeader } from '@/components/shared/page-header'
import { LoadErrorBanner } from '@/components/shared/data-table'

export function PipelineClient() {
  const t = useTranslations('pipeline')
  const { formatAmount } = useFormatters()

  const { data, isLoading, isError, refetch } = usePipeline()
  const deals = data?.data ?? []

  const totalValue = deals.reduce((sum, d) => sum + Number(d.netSaleValue), 0)

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('title')}
        description={
          deals.length > 0
            ? t('summary', {
                count: deals.length,
                amount: formatAmount(totalValue),
              })
            : undefined
        }
      />

      {isError && <LoadErrorBanner onRetry={() => void refetch()} />}

      {isLoading ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-72 w-64 shrink-0 rounded-lg border border-border bg-muted animate-pulse" />
          ))}
        </div>
      ) : !isError ? (
        <PipelineBoard deals={deals} />
      ) : null}
    </div>
  )
}
