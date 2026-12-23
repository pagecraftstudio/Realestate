'use client'

import { useTranslations } from 'next-intl'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SpinnerProps {
  size?:      'sm' | 'md' | 'lg'
  className?: string
  label?:     string
}

const SIZE_MAP = {
  sm: 'h-3.5 w-3.5',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
} as const

export function Spinner({ size = 'md', className, label }: SpinnerProps) {
  const tA11y = useTranslations('accessibility')
  const resolvedLabel = label ?? tA11y('loading')

  return (
    <span role="status" aria-label={resolvedLabel} className="inline-flex items-center">
      <Loader2 className={cn('animate-spin text-muted-foreground', SIZE_MAP[size], className)} aria-hidden="true" />
      <span className="sr-only">{resolvedLabel}</span>
    </span>
  )
}

export interface LoadingStateProps {
  label?:     string
  className?: string
}

export function LoadingState({ label, className }: LoadingStateProps) {
  const tCommon = useTranslations('common')
  const resolvedLabel = label ?? tCommon('loading')

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex min-h-[160px] flex-col items-center justify-center gap-2.5 text-muted-foreground', className)}
    >
      <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
      <span className="text-xs font-medium">{resolvedLabel}</span>
    </div>
  )
}
