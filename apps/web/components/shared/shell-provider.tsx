'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { usePathname } from 'next/navigation'

const SIDEBAR_STORAGE_KEY = 'ablaj.shell.sidebarCollapsed'

interface ShellContextValue {
  collapsed:          boolean
  toggleCollapsed:    () => void
  mobileOpen:         boolean
  setMobileOpen:      (open: boolean) => void
  openMobile:         () => void
  closeMobile:        () => void
  mobileTriggerRef:   RefObject<HTMLButtonElement>
  restoreMobileFocus: () => void
}

const ShellContext = createContext<ShellContextValue | null>(null)

export function ShellProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const mobileTriggerRef = useRef<HTMLButtonElement>(null)
  const lastFocusedRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY)
      if (stored === '1') setCollapsed(true)
    } catch {
      // Ignore storage access failures in private browsing contexts
    }
  }, [])

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0')
      } catch {
        // Ignore storage write failures
      }
      return next
    })
  }, [])

  const openMobile = useCallback(() => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      lastFocusedRef.current = document.activeElement
    }
    setMobileOpen(true)
  }, [])

  const closeMobile = useCallback(() => setMobileOpen(false), [])

  const restoreMobileFocus = useCallback(() => {
    const trigger = mobileTriggerRef.current
    if (trigger && trigger.isConnected && trigger.offsetParent !== null) {
      trigger.focus()
      return
    }
    const previous = lastFocusedRef.current
    if (previous && previous.isConnected && previous.offsetParent !== null) {
      previous.focus()
    }
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  // Close the modal mobile drawer if the viewport expands to the desktop breakpoint
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(min-width: 1024px)')
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false)
    }
    if (mq.matches && mobileOpen) setMobileOpen(false)
    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [mobileOpen])

  const value = useMemo<ShellContextValue>(
    () => ({
      collapsed,
      toggleCollapsed,
      mobileOpen,
      setMobileOpen,
      openMobile,
      closeMobile,
      mobileTriggerRef,
      restoreMobileFocus,
    }),
    [collapsed, toggleCollapsed, mobileOpen, openMobile, closeMobile, restoreMobileFocus],
  )

  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>
}

export function useShell(): ShellContextValue {
  const ctx = useContext(ShellContext)
  if (!ctx) throw new Error('useShell must be used inside <ShellProvider>')
  return ctx
}
