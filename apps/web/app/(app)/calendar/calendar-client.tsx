'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { ChevronLeft, ChevronRight, Clock, Eye, CheckSquare, CalendarDays } from 'lucide-react'
import { useViewings } from '@/lib/hooks/use-viewings'
import { useTasks } from '@/lib/hooks/use-tasks'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { PageHeader } from '@/components/shared/page-header'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type CalView = 'month' | 'week'

const DATE_ONLY_OR_UTC_MIDNIGHT_RE = /^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.000)?Z)?$/

function startOfWeek(d: Date) {
  const s = new Date(d)
  s.setDate(d.getDate() - d.getDay())
  s.setHours(0, 0, 0, 0)
  return s
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function localDayKey(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dueDayKey(raw: string): string | null {
  const match = DATE_ONLY_OR_UTC_MIDNIGHT_RE.exec(raw.trim())
  if (match) return match[1]!
  const dt = new Date(raw)
  return Number.isNaN(dt.getTime()) ? null : localDayKey(dt)
}

interface CalEvent {
  id: string
  kind: 'viewing' | 'task'
  title: string
  day: string // YYYY-MM-DD
  rawDate: string
  time?: string
  status?: string
  description?: string | null
  href: string
}

export function CalendarClient() {
  const t = useTranslations('calendar')
  const tCommon = useTranslations('common')
  const { locale, formatDate, formatTime, formatNumber } = useFormatters()

  const [view, setView] = useState<CalView>('month')
  const [anchor, setAnchor] = useState(() => new Date())
  const [selectedEvent, setSelectedEvent] = useState<CalEvent | null>(null)

  const intlLocale = locale === 'ar' ? 'ar-EG' : 'en-GB'

  const weekdays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(intlLocale, { weekday: 'short', timeZone: 'UTC' })
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(Date.UTC(2024, 0, 7 + i))))
  }, [intlLocale])

  const { from, to } = useMemo(() => {
    if (view === 'month') {
      const s = startOfMonth(anchor)
      const e = new Date(s.getFullYear(), s.getMonth() + 1, 0, 23, 59, 59)
      return { from: s.toISOString(), to: e.toISOString() }
    } else {
      const s = startOfWeek(anchor)
      const e = new Date(s)
      e.setDate(s.getDate() + 6)
      e.setHours(23, 59, 59)
      return { from: s.toISOString(), to: e.toISOString() }
    }
  }, [anchor, view])

  const viewingsQuery = useViewings({ from, to, page: 1, limit: 200 })
  const tasksQuery = useTasks({ limit: 200 })
  const hasError = viewingsQuery.isError || tasksQuery.isError

  const events: CalEvent[] = useMemo(() => {
    const out: CalEvent[] = []
    for (const v of viewingsQuery.data?.data ?? []) {
      const dt = new Date(v.scheduledAt)
      if (Number.isNaN(dt.getTime())) continue
      const day = localDayKey(dt)
      const time = formatTime(dt)
      const who = v.lead?.fullName ?? v.customer?.fullName ?? tCommon('unknown')
      out.push({
        id: `viewing-${v.id}`,
        kind: 'viewing',
        title: t('viewingEvent', { name: who }),
        day,
        rawDate: v.scheduledAt,
        time,
        status: v.status,
        description: v.notes ?? v.unit?.unitNumber ?? null,
        href: '/viewings',
      })
    }
    for (const task of tasksQuery.data?.data ?? []) {
      if (!task.dueAt) continue
      const day = dueDayKey(task.dueAt)
      if (!day) continue
      out.push({
        id: `task-${task.id}`,
        kind: 'task',
        title: task.title,
        day,
        rawDate: task.dueAt,
        status: task.status,
        description: task.description ?? null,
        href: '/tasks',
      })
    }
    return out
  }, [viewingsQuery.data, tasksQuery.data, formatTime, t, tCommon])

  const days: Date[] = useMemo(() => {
    if (view === 'week') {
      const s = startOfWeek(anchor)
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(s)
        d.setDate(s.getDate() + i)
        return d
      })
    }
    const first = startOfMonth(anchor)
    const gridStart = new Date(first)
    gridStart.setDate(1 - first.getDay())
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      return d
    })
  }, [anchor, view])

  const agendaGroups = useMemo(() => {
    const visibleKeys = new Set(days.map(localDayKey))
    const byDay = new Map<string, CalEvent[]>()
    for (const ev of events) {
      if (!visibleKeys.has(ev.day)) continue
      const list = byDay.get(ev.day) ?? []
      list.push(ev)
      byDay.set(ev.day, list)
    }
    return Array.from(byDay.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [days, events])

  function navigate(step: -1 | 1) {
    const n = new Date(anchor)
    if (view === 'month') n.setMonth(anchor.getMonth() + step)
    else n.setDate(anchor.getDate() + step * 7)
    setAnchor(n)
  }

  const periodLabel = useMemo(() => {
    if (view === 'month') {
      return new Intl.DateTimeFormat(intlLocale, { month: 'long', year: 'numeric' }).format(anchor)
    }
    const firstDay = days[0]
    return firstDay ? t('weekOf', { date: formatDate(firstDay) }) : ''
  }, [view, intlLocale, anchor, days, t, formatDate])

  const today = localDayKey(new Date())

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('title')}
        className="mb-0"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={t('viewToggleAria')}
              className="flex items-center gap-0.5 rounded-md bg-muted p-0.5"
            >
              {(['month', 'week'] as CalView[]).map((v) => (
                <button
                  type="button"
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={cn(
                    'rounded px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    view === v
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {t(v)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => navigate(-1)}
                aria-label={t('previousPeriod')}
                className="h-8 w-8"
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
              <span className="min-w-[140px] px-2 text-center text-sm font-medium text-foreground">
                {periodLabel}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => navigate(1)}
                aria-label={t('nextPeriod')}
                className="h-8 w-8"
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAnchor(new Date())}
            >
              {t('today')}
            </Button>
          </div>
        }
      />

      {hasError && (
        <LoadErrorBanner
          onRetry={() => {
            void viewingsQuery.refetch()
            void tasksQuery.refetch()
          }}
        />
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
          {t('viewings')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
          {t('tasks')}
        </span>
      </div>

      {/* Mobile Agenda View */}
      <div className="space-y-3 md:hidden">
        {agendaGroups.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-8 w-8" aria-hidden="true" />}
            title={t('noEvents')}
            description={t('noEventsDesc')}
          />
        ) : (
          agendaGroups.map(([dayKey, dayEvents]) => {
            const isToday = dayKey === today
            return (
              <div
                key={dayKey}
                className={cn(
                  'rounded-lg border border-border bg-card overflow-hidden',
                  isToday && 'border-accent/50',
                )}
              >
                <div
                  className={cn(
                    'flex items-center justify-between border-b border-border px-4 py-2 text-xs font-semibold',
                    isToday ? 'bg-accent/10 text-foreground' : 'bg-muted/50 text-muted-foreground',
                  )}
                >
                  <span>{formatDate(dayKey)}</span>
                  {isToday && <Badge tone="accent">{t('today')}</Badge>}
                </div>
                <div className="divide-y divide-border">
                  {dayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="flex w-full items-start gap-3 px-4 py-3 text-start transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span
                        className={cn(
                          'mt-1 h-2 w-2 shrink-0 rounded-full',
                          ev.kind === 'viewing' ? 'bg-accent' : 'bg-warning',
                        )}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{ev.title}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>{ev.kind === 'viewing' ? t('viewings') : t('tasks')}</span>
                          {ev.time && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {ev.time}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Desktop Calendar Grid */}
      <div className="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
        <div className="grid grid-cols-7 border-b border-border bg-muted/50">
          {weekdays.map((d, idx) => (
            <div
              key={idx}
              className="px-2 py-2.5 text-center text-xs font-medium text-muted-foreground"
            >
              {d}
            </div>
          ))}
        </div>

        <div className={cn('grid grid-cols-7', view === 'month' ? 'grid-rows-6' : 'grid-rows-1')}>
          {days.map((day) => {
            const key = localDayKey(day)
            const dayEvents = events.filter((e) => e.day === key)
            const isToday = key === today
            const isCurrentMonth = view === 'month' ? day.getMonth() === anchor.getMonth() : true

            return (
              <div
                key={key}
                className={cn(
                  'min-h-[96px] border-b border-e border-border p-1.5',
                  !isCurrentMonth && 'bg-muted/20 opacity-50',
                  isToday && 'bg-accent/10',
                )}
              >
                <div
                  className={cn(
                    'mb-1 flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium tabular-nums',
                    isToday ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
                  )}
                >
                  {formatNumber(day.getDate())}
                </div>
                <div className="space-y-0.5">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      title={ev.title}
                      className={cn(
                        'block w-full truncate rounded px-1.5 py-0.5 text-start text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        ev.kind === 'viewing'
                          ? 'bg-accent/15 text-foreground hover:bg-accent/25 dark:text-accent'
                          : 'bg-warning/15 text-warning hover:bg-warning/25',
                      )}
                    >
                      {ev.time && <span className="me-1 opacity-75 tabular-nums">{ev.time}</span>}
                      {ev.title}
                    </button>
                  ))}
                  {dayEvents.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(dayEvents[3] ?? null)}
                      className="ps-1 text-[10px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline tabular-nums"
                    >
                      {t('moreEventsCount', { count: formatNumber(dayEvents.length - 3) })}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Event Detail Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => { if (!open) setSelectedEvent(null) }}>
        <DialogContent className="max-w-sm">
          {selectedEvent && (
            <>
              <DialogHeader>
                <div className="mb-1 flex items-center gap-2">
                  <Badge tone={selectedEvent.kind === 'viewing' ? 'accent' : 'warning'}>
                    {selectedEvent.kind === 'viewing' ? (
                      <Eye className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <CheckSquare className="h-3 w-3" aria-hidden="true" />
                    )}
                    {selectedEvent.kind === 'viewing' ? t('viewings') : t('tasks')}
                  </Badge>
                  {selectedEvent.status && <StatusBadge value={selectedEvent.status} />}
                </div>
                <DialogTitle>{selectedEvent.title}</DialogTitle>
                <DialogDescription className="tabular-nums">
                  {formatDate(selectedEvent.rawDate)}
                  {selectedEvent.time ? ` · ${selectedEvent.time}` : ''}
                </DialogDescription>
              </DialogHeader>

              {selectedEvent.description && (
                <p className="mt-3 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-foreground">
                  {selectedEvent.description}
                </p>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedEvent(null)}>
                  {tCommon('close')}
                </Button>
                <Button asChild>
                  <Link href={selectedEvent.href} onClick={() => setSelectedEvent(null)}>
                    {tCommon('viewDetails')}
                  </Link>
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
