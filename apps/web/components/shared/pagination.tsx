'use client'

import { useLocale, useTranslations } from 'next-intl'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn, formatNumber } from '@/lib/utils'

interface Props {
  page:     number
  pages:    number
  total:    number
  limit?:   number
  onChange: (page: number) => void
}

export function Pagination({ page, pages, total, limit = 20, onChange }: Props) {
  const locale = useLocale()
  const t = useTranslations('pagination')

  if (pages <= 1) return null

  const from = (page - 1) * limit + 1
  const to = Math.min(page * limit, total)

  return (
    <nav
      aria-label={t('navigationLabel')}
      className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"
    >
      <span className="tabular-nums">
        {t('range', {
          from:  formatNumber(from, locale),
          to:    formatNumber(to, locale),
          total: formatNumber(total, locale),
        })}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          aria-label={t('previous')}
          className="rounded-md border border-border p-1.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </button>
        {Array.from({ length: Math.min(pages, 7) }, (_, i) => {
          const p = pages <= 7 ? i + 1 : i + Math.max(1, page - 3)
          if (p > pages) return null
          const isCurrent = p === page
          const formattedPage = formatNumber(p, locale)
          return (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-current={isCurrent ? 'page' : undefined}
              aria-label={t('goToPage', { page: formattedPage })}
              className={cn(
                'rounded-md border px-3 py-1 tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isCurrent
                  ? 'border-accent bg-accent/15 font-medium text-foreground'
                  : 'border-border hover:bg-muted',
              )}
            >
              {formattedPage}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page === pages}
          aria-label={t('next')}
          className="rounded-md border border-border p-1.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
