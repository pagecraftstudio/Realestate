import React, { createElement, isValidElement } from 'react'
import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

interface Props {
  icon?: LucideIcon | React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ icon, title, description, action, className }: Props) {
  // Lucide icons are forwardRef objects, not functions, so test for an element instead.
  const iconNode = !icon || isValidElement(icon)
    ? icon
    : createElement(icon as LucideIcon, { className: 'h-6 w-6 text-muted-foreground' })

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-card p-12 text-center',
        className,
      )}
    >
      {iconNode && (
        <div className="rounded-full bg-muted p-3">
          {iconNode}
        </div>
      )}
      <div>
        <p className="font-medium text-foreground">{title}</p>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}
