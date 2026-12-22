import type { HTMLAttributes, ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

const alertStyles = cva(
  'flex items-start gap-3 rounded-lg border px-4 py-3 text-sm leading-[1.5]',
  {
    variants: {
      tone: {
        neutral:     'border-border bg-surface text-foreground',
        info:        'border-info/30 bg-info/10 text-foreground',
        success:     'border-success/30 bg-success/10 text-foreground',
        warning:     'border-warning/35 bg-warning/10 text-foreground',
        destructive: 'border-destructive/35 bg-destructive/10 text-foreground',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
)

const TONE_ICON = {
  neutral:     <Info className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" aria-hidden="true" />,
  info:        <Info className="h-4 w-4 shrink-0 text-info mt-0.5" aria-hidden="true" />,
  success:     <CheckCircle2 className="h-4 w-4 shrink-0 text-success mt-0.5" aria-hidden="true" />,
  warning:     <AlertTriangle className="h-4 w-4 shrink-0 text-warning mt-0.5" aria-hidden="true" />,
  destructive: <AlertCircle className="h-4 w-4 shrink-0 text-destructive mt-0.5" aria-hidden="true" />,
} as const

export interface AlertProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>,
    VariantProps<typeof alertStyles> {
  title?: string
  icon?:  ReactNode
}

export function Alert({
  className,
  tone = 'neutral',
  title,
  icon,
  children,
  ...rest
}: AlertProps) {
  const resolvedTone = tone ?? 'neutral'
  return (
    <div
      role={resolvedTone === 'destructive' ? 'alert' : 'status'}
      className={cn(alertStyles({ tone: resolvedTone }), className)}
      {...rest}
    >
      {icon ?? TONE_ICON[resolvedTone]}
      <div className="min-w-0 flex-1 space-y-0.5">
        {title && <p className="text-sm font-semibold text-foreground">{title}</p>}
        {children && <div className="text-[13px] text-muted-foreground">{children}</div>}
      </div>
    </div>
  )
}
