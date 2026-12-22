import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

export const badgeStyles = cva(
  'inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-medium leading-[1.35]',
  {
    variants: {
      tone: {
        neutral:     'border-border bg-muted text-muted-foreground',
        primary:     'border-transparent bg-primary text-primary-foreground',
        champagne:   'border-transparent bg-secondary text-secondary-foreground',
        accent:      'border-accent/35 bg-accent/15 text-foreground dark:text-accent',
        outline:     'border-border bg-surface text-foreground',
        success:     'border-success/30 bg-success/10 text-success',
        warning:     'border-warning/30 bg-warning/10 text-warning',
        info:        'border-info/30 bg-info/10 text-info',
        destructive: 'border-destructive/30 bg-destructive/10 text-destructive',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeStyles> {
  /** Backward-friendly alias for `tone`. */
  variant?: VariantProps<typeof badgeStyles>['tone']
}

export function Badge({ className, tone, variant, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(badgeStyles({ tone: variant ?? tone }), className)}
      {...rest}
    />
  )
}
