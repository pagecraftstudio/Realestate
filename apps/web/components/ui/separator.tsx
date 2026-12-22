'use client'

import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import * as RadixSeparator from '@radix-ui/react-separator'
import { cn } from '@/lib/utils'

export const Separator = forwardRef<
  ElementRef<typeof RadixSeparator.Root>,
  ComponentPropsWithoutRef<typeof RadixSeparator.Root>
>(function AblajSeparator({ className, orientation = 'horizontal', decorative = true, ...rest }, ref) {
  const axisClass = orientation === 'vertical' ? 'h-full w-px' : 'h-px w-full'
  return (
    <RadixSeparator.Root
      ref={ref}
      decorative={decorative}
      orientation={orientation}
      className={cn('shrink-0 bg-border', axisClass, className)}
      {...rest}
    />
  )
})
