'use client'

import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
  {
    variants: {
      variant: {
        primary:     'bg-primary text-primary-foreground hover:bg-primary/90',
        secondary:   'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        outline:     'border border-input bg-surface text-foreground hover:bg-muted hover:text-foreground',
        ghost:       'text-foreground hover:bg-muted hover:text-foreground',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
      },
      size: {
        sm:      'h-8 px-3 text-xs',
        default: 'h-9 px-4 text-sm',
        lg:      'h-10 px-5 text-sm',
        icon:    'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size:    'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      disabled,
      children,
      onClick,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button'
    const isDisabled = Boolean(disabled || loading)

    if (asChild && React.isValidElement(children)) {
      const childProps = (children.props ?? {}) as React.HTMLAttributes<HTMLElement>

      const mergedOnClick = (e: React.MouseEvent<HTMLElement>) => {
        if (isDisabled) {
          e.preventDefault()
          e.stopPropagation()
          return
        }
        childProps.onClick?.(e)
        onClick?.(e as unknown as React.MouseEvent<HTMLButtonElement>)
      }

      const mergedOnKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
        if (isDisabled && (e.key === 'Enter' || e.key === ' ' || e.code === 'Space')) {
          e.preventDefault()
          e.stopPropagation()
          return
        }
        childProps.onKeyDown?.(e)
        onKeyDown?.(e as unknown as React.KeyboardEvent<HTMLButtonElement>)
      }

      let childChildren = (childProps as { children?: React.ReactNode }).children
      if (loading) {
        childChildren = (
          <>
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            <span>{childChildren}</span>
          </>
        )
      }

      const modifiedChild = React.cloneElement(
        children as React.ReactElement,
        {
          'aria-disabled': isDisabled ? true : childProps['aria-disabled'],
          'aria-busy': loading ? true : childProps['aria-busy'],
          tabIndex: isDisabled ? -1 : (childProps.tabIndex ?? props.tabIndex),
          onClick: mergedOnClick,
          onKeyDown: mergedOnKeyDown,
        },
        childChildren,
      )

      return (
        <Comp
          ref={ref}
          className={cn(buttonVariants({ variant, size }), className)}
          aria-busy={loading ? true : undefined}
          aria-disabled={isDisabled ? true : undefined}
          {...props}
        >
          {modifiedChild}
        </Comp>
      )
    }

    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={isDisabled}
        aria-busy={loading ? true : undefined}
        aria-disabled={isDisabled ? true : undefined}
        onClick={onClick}
        onKeyDown={onKeyDown}
        {...props}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            <span>{children}</span>
          </>
        ) : (
          children
        )}
      </Comp>
    )
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
