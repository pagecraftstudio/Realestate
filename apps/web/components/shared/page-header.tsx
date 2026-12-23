'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface BreadcrumbItem {
  label: string
  href?: string
}

interface BreadcrumbsProps {
  items:      BreadcrumbItem[]
  ariaLabel?: string
  className?: string
}

/**
 * RTL-safe breadcrumb trail using logical spacing and mirrored chevron icon.
 */
export function Breadcrumbs({
  items,
  ariaLabel,
  className,
}: BreadcrumbsProps) {
  const tShell = useTranslations('shell')
  if (!items.length) return null

  return (
    <nav aria-label={ariaLabel ?? tShell('breadcrumbLabel')} className={cn('min-w-0', className)}>
      <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1
          return (
            <li key={`${item.href ?? item.label}-${idx}`} className="flex min-w-0 items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 rtl:rotate-180"
                  aria-hidden="true"
                />
              )}
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={cn('truncate', isLast && 'font-medium text-foreground')}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="truncate rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

interface PageHeaderProps {
  title:        string
  description?: string
  breadcrumbs?: BreadcrumbItem[]
  actions?:     ReactNode
  meta?:        ReactNode
  className?:   string
}

/**
 * Shared ABLAJ page header primitive for consistent spacing, hierarchy, and RTL alignment.
 */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  meta,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('mb-6 flex flex-col gap-3 border-b border-border pb-5', className)}>
      {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="typo-page-title truncate">{title}</h1>
            {meta}
          </div>
          {description && <p className="typo-body-secondary max-w-3xl">{description}</p>}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </header>
  )
}

interface PageContainerProps {
  children:   ReactNode
  className?: string
  wide?:      boolean
}

export function PageContainer({ children, className, wide = false }: PageContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full p-4 sm:p-6',
        wide ? 'max-w-[1600px]' : 'max-w-screen-2xl',
        className,
      )}
    >
      {children}
    </div>
  )
}
