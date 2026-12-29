'use client'

import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DataTableCardProps {
  children: ReactNode
  className?: string
}

/**
 * Single-elevation RTL-safe table container with horizontal scrolling on narrow viewports.
 */
export function DataTableCard({ children, className }: DataTableCardProps) {
  return (
    <div
      className={cn(
        'relative overflow-x-auto rounded-lg border border-border bg-card',
        className,
      )}
    >
      <table className="w-full text-sm">{children}</table>
    </div>
  )
}

interface DataTableHeadProps {
  children: ReactNode
  className?: string
}

export function DataTableHead({ children, className }: DataTableHeadProps) {
  return (
    <thead className={cn('border-b border-border bg-muted/50', className)}>
      {children}
    </thead>
  )
}

interface DataTableHeaderCellProps {
  children?: ReactNode
  align?: 'start' | 'end' | 'center'
  className?: string
}

export function DataTableHeaderCell({
  children,
  align = 'start',
  className,
}: DataTableHeaderCellProps) {
  const alignClass =
    align === 'end' ? 'text-end' : align === 'center' ? 'text-center' : 'text-start'
  return (
    <th
      scope="col"
      className={cn(
        'px-4 py-2.5 text-xs font-medium text-muted-foreground whitespace-nowrap',
        alignClass,
        className,
      )}
    >
      {children}
    </th>
  )
}

interface DataTableBodyProps {
  children: ReactNode
  className?: string
}

export function DataTableBody({ children, className }: DataTableBodyProps) {
  return <tbody className={cn('divide-y divide-border', className)}>{children}</tbody>
}

interface DataTableSkeletonProps {
  rows?: number
  className?: string
}

export function DataTableSkeleton({ rows = 6, className }: DataTableSkeletonProps) {
  return (
    <div className={cn('overflow-hidden rounded-lg border border-border bg-card', className)}>
      <div className="h-10 border-b border-border bg-muted/50" />
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3">
            <div className="h-4 w-36 rounded bg-muted animate-pulse" />
            <div className="h-4 w-24 rounded bg-muted animate-pulse" />
            <div className="h-4 flex-1 rounded bg-muted animate-pulse" />
            <div className="h-4 w-20 rounded bg-muted animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  )
}

interface LoadErrorBannerProps {
  onRetry: () => void
  message?: string
  className?: string
}

export function LoadErrorBanner({ onRetry, message, className }: LoadErrorBannerProps) {
  const tErrors = useTranslations('errors')
  const tCommon = useTranslations('common')
  return (
    <div
      role="alert"
      className={cn(
        'flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive',
        className,
      )}
    >
      <span className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message ?? tErrors('loadFailed')}</span>
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded-md border border-destructive/30 px-3 py-1 text-xs font-medium transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {tCommon('retry')}
      </button>
    </div>
  )
}
