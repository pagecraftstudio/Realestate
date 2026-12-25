'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SearchableOption {
  value: string
  label: string
  subtitle?: string
  meta?: string
}

interface SearchableSelectProps {
  options: SearchableOption[]
  value: string
  onChange: (value: string) => void
  placeholder: string
  searchPlaceholder: string
  emptyLabel: string
  clearLabel?: string
  loading?: boolean
  loadingLabel?: string
  disabled?: boolean
  allowClear?: boolean
  id?: string
  className?: string
  onSearchChange?: (query: string) => void
}

/**
 * Accessible, RTL-safe searchable selector backed by live query options.
 * Eliminates raw CUID/ID text inputs across Contracts, Offers, Viewings, and Property Matching.
 */
export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  clearLabel,
  loading = false,
  loadingLabel,
  disabled = false,
  allowClear = false,
  id,
  className,
  onSearchChange,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()

  const selected = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || onSearchChange) return options
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q)) ||
        (opt.meta && opt.meta.toLowerCase().includes(q)),
    )
  }, [options, query, onSearchChange])

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => inputRef.current?.focus(), 0)
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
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
      clearTimeout(timer)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [open])

  function handleQuery(next: string) {
    setQuery(next)
    onSearchChange?.(next)
  }

  return (
    <div ref={rootRef} className={cn('relative w-full', className)}>
      <div className="relative flex items-center">
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          onClick={() => !disabled && setOpen((v) => !v)}
          className={cn(
            'flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 text-start text-sm transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            'disabled:cursor-not-allowed disabled:opacity-50',
            selected ? 'text-foreground' : 'text-muted-foreground',
          )}
        >
          <span className="truncate">
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        {allowClear && selected && !disabled && (
          <button
            type="button"
            aria-label={clearLabel ?? 'Clear'}
            onClick={(e) => {
              e.stopPropagation()
              onChange('')
              handleQuery('')
            }}
            className="absolute end-8 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute start-0 top-full z-50 mt-1 w-full overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-md">
          <div className="relative border-b border-border p-2">
            <Search
              className="pointer-events-none absolute start-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => handleQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-sm border border-input bg-background ps-8 pe-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <ul
            id={listId}
            role="listbox"
            className="max-h-56 overflow-y-auto p-1"
          >
            {loading ? (
              <li className="px-3 py-4 text-center text-xs text-muted-foreground">
                {loadingLabel ?? '...'}
              </li>
            ) : filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-muted-foreground">
                {emptyLabel}
              </li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value
                return (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt.value)
                        setOpen(false)
                        handleQuery('')
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-start text-sm transition-colors',
                        isSelected
                          ? 'bg-accent/15 text-foreground'
                          : 'hover:bg-muted',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">{opt.label}</p>
                        {opt.subtitle && (
                          <p className="truncate text-xs text-muted-foreground">{opt.subtitle}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {opt.meta && (
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {opt.meta}
                          </span>
                        )}
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        )}
                      </div>
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
