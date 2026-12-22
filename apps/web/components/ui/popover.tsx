'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/utils'

interface PopoverCtx {
  open:      boolean
  setOpen:   (v: boolean) => void
  contentId: string
  rootRef:   React.RefObject<HTMLDivElement>
}

const Context = createContext<PopoverCtx | null>(null)

function usePopoverContext(): PopoverCtx {
  const ctx = useContext(Context)
  if (!ctx) throw new Error('Popover subcomponents must render inside <Popover>.')
  return ctx
}

export interface PopoverProps {
  open?:         boolean
  defaultOpen?:  boolean
  onOpenChange?: (open: boolean) => void
  children:      ReactNode
  className?:    string
}

export function Popover({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
  className,
}: PopoverProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const rootRef = useRef<HTMLDivElement>(null)
  const contentId = useId()
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen

  const setOpen = useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [controlledOpen, onOpenChange],
  )

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    function onPointerDown(e: MouseEvent | TouchEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [open, setOpen])

  return (
    <Context.Provider value={{ open, setOpen, contentId, rootRef }}>
      <div ref={rootRef} className={cn('relative inline-block', className)}>
        {children}
      </div>
    </Context.Provider>
  )
}

export interface PopoverTriggerProps extends HTMLAttributes<HTMLButtonElement> {
  disabled?: boolean
}

export function PopoverTrigger({ children, onClick, disabled, className, ...rest }: PopoverTriggerProps) {
  const { open, setOpen, contentId } = usePopoverContext()
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? contentId : undefined}
      aria-haspopup="dialog"
      disabled={disabled}
      onClick={(e) => {
        if (!disabled) setOpen(!open)
        onClick?.(e)
      }}
      className={cn(className)}
      {...rest}
    >
      {children}
    </button>
  )
}

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  align?: 'start' | 'end' | 'center'
  side?:  'top' | 'bottom'
}

export function PopoverContent({
  align = 'start',
  side = 'bottom',
  className,
  children,
  ...rest
}: PopoverContentProps) {
  const { open, contentId } = usePopoverContext()
  if (!open) return null

  const alignClass =
    align === 'end'
      ? 'end-0'
      : align === 'center'
        ? 'start-1/2 -translate-x-1/2 rtl:translate-x-1/2'
        : 'start-0'
  const sideClass = side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'

  return (
    <div
      id={contentId}
      role="dialog"
      className={cn(
        'absolute z-50 w-72 rounded-md border border-border bg-popover p-4 text-popover-foreground shadow-md',
        alignClass,
        sideClass,
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}
