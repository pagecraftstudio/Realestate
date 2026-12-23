'use client'

import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import * as RadixMenu from '@radix-ui/react-dropdown-menu'
import { useLocale } from 'next-intl'
import { getLocaleDirection } from '@/i18n/config'
import { cn } from '@/lib/utils'

export function DropdownMenu({
  dir,
  ...props
}: ComponentPropsWithoutRef<typeof RadixMenu.Root>) {
  const locale = useLocale()
  const resolvedDir = dir ?? getLocaleDirection(locale)
  return <RadixMenu.Root dir={resolvedDir} {...props} />
}

export const DropdownMenuTrigger = RadixMenu.Trigger
export const DropdownMenuGroup = RadixMenu.Group
export const DropdownMenuPortal = RadixMenu.Portal

export const DropdownMenuContent = forwardRef<
  ElementRef<typeof RadixMenu.Content>,
  ComponentPropsWithoutRef<typeof RadixMenu.Content>
>(function AblajDropdownContent({ className, sideOffset = 6, ...rest }, ref) {
  return (
    <RadixMenu.Portal>
      <RadixMenu.Content
        ref={ref}
        sideOffset={sideOffset}
        className={cn(
          'z-50 min-w-[11rem] overflow-hidden rounded-md border border-border bg-popover p-1 text-start text-popover-foreground shadow-md',
          className,
        )}
        {...rest}
      />
    </RadixMenu.Portal>
  )
})

export const DropdownMenuItem = forwardRef<
  ElementRef<typeof RadixMenu.Item>,
  ComponentPropsWithoutRef<typeof RadixMenu.Item> & { destructive?: boolean }
>(function AblajDropdownItem({ className, destructive = false, ...rest }, ref) {
  return (
    <RadixMenu.Item
      ref={ref}
      className={cn(
        'relative flex cursor-pointer select-none items-center gap-2 rounded-sm px-2.5 py-1.5 text-sm outline-none transition-colors',
        destructive
          ? 'text-destructive focus:bg-destructive/10 focus:text-destructive'
          : 'text-foreground focus:bg-muted focus:text-foreground',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className,
      )}
      {...rest}
    />
  )
})

export const DropdownMenuLabel = forwardRef<
  ElementRef<typeof RadixMenu.Label>,
  ComponentPropsWithoutRef<typeof RadixMenu.Label>
>(function AblajDropdownLabel({ className, ...rest }, ref) {
  return (
    <RadixMenu.Label
      ref={ref}
      className={cn('px-2.5 py-1.5 text-xs font-medium text-muted-foreground', className)}
      {...rest}
    />
  )
})

export const DropdownMenuSeparator = forwardRef<
  ElementRef<typeof RadixMenu.Separator>,
  ComponentPropsWithoutRef<typeof RadixMenu.Separator>
>(function AblajDropdownSeparator({ className, ...rest }, ref) {
  return (
    <RadixMenu.Separator
      ref={ref}
      className={cn('-mx-1 my-1 h-px bg-border', className)}
      {...rest}
    />
  )
})
