'use client'
import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle, ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'
import { useViewings } from '@/lib/hooks/use-viewings'
import { useTasks } from '@/lib/hooks/use-tasks'
import { useFormatters } from '@/lib/hooks/use-formatters'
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
  title: string
  day: string // YYYY-MM-DD
  color: 'indigo' | 'amber'
  time?: string
}

export function CalendarClient() {
  const t = useTranslations('calendar')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { locale, formatDate, formatTime, formatNumber } = useFormatters()

  const [view, setView] = useState<CalView>('month')
  const [anchor, setAnchor] = useState(() => new Date())

  const intlLocale = locale === 'ar' ? 'ar-EG' : 'en-GB'

  const weekdays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(intlLocale, { weekday: 'short', timeZone: 'UTC' })
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(Date.UTC(2024, 0, 7 + i))))
  }, [intlLocale])

  // Date window for API calls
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
        title: t('viewingEvent', { name: who }),
        day,
        color: 'indigo',
        time,
      })
    }
    for (const task of tasksQuery.data?.data ?? []) {
      if (!task.dueAt) continue
      const day = dueDayKey(task.dueAt)
      if (!day) continue
      out.push({ id: `task-${task.id}`, title: task.title, day, color: 'amber' })
    }
    return out
  }, [viewingsQuery.data, tasksQuery.data, formatTime, t, tCommon])

  // Build grid days
  const days: Date[] = useMemo(() => {
    if (view === 'week') {
      const s = startOfWeek(anchor)
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(s)
        d.setDate(s.getDate() + i)
        return d
      })
    }
    // month: grid starts from Sunday before first of month
    const first = startOfMonth(anchor)
    const gridStart = new Date(first)
    gridStart.setDate(1 - first.getDay())
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      return d
    })
  }, [anchor, view])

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
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-6 w-6 text-indigo-500" />
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">{t('title')}</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* View toggle */}
          <div
            role="group"
            aria-label={t('viewToggleAria')}
            className="flex rounded-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden text-sm"
          >
            {(['month', 'week'] as CalView[]).map((v) => (
              <button
                type="button"
                key={v}
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={cn(
                  'px-3 py-1.5',
                  view === v
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700',
                )}
              >
                {t(v)}
              </button>
            ))}
          </div>
          {/* Nav */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label={t('previousPeriod')}
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </button>
            <span className="min-w-[140px] px-2 text-center text-sm font-medium text-foreground">
              {periodLabel}
            </span>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label={t('nextPeriod')}
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setAnchor(new Date())}
            className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            {t('today')}
          </button>
        </div>
      </div>

      {hasError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {tErrors('loadFailed')}
          </span>
          <button
            type="button"
            onClick={() => {
              viewingsQuery.refetch()
              tasksQuery.refetch()
            }}
            className="rounded-md border border-destructive/30 px-3 py-1 text-xs font-medium hover:bg-destructive/10 transition-colors"
          >
            {tCommon('retry')}
          </button>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-indigo-500" />
          {t('viewings')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          {t('tasks')}
        </span>
      </div>

      {/* Grid */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        {/* Weekday headers */}
        <div className="grid grid-cols-7">
          {weekdays.map((d, idx) => (
            <div
              key={idx}
              className="bg-zinc-50 dark:bg-zinc-800/60 px-2 py-2 text-xs font-medium text-zinc-500 text-center border-b border-zinc-200 dark:border-zinc-800"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div className={cn('grid grid-cols-7', view === 'month' ? 'grid-rows-6' : 'grid-rows-1')}>
          {days.map((day, i) => {
            const key = localDayKey(day)
            const dayEvents = events.filter((e) => e.day === key)
            const isToday = key === today
            const isCurrentMonth = view === 'month' ? day.getMonth() === anchor.getMonth() : true

            return (
              <div
                key={key}
                className={cn(
                  'min-h-[90px] p-1.5 border-b border-e border-zinc-100 dark:border-zinc-800',
                  !isCurrentMonth && 'opacity-40',
                  isToday && 'bg-indigo-50/50 dark:bg-indigo-950/20',
                )}
              >
                <div
                  className={cn(
                    'text-xs font-medium mb-1 h-5 w-5 flex items-center justify-center rounded-full tabular-nums',
                    isToday ? 'bg-indigo-600 text-white' : 'text-zinc-600 dark:text-zinc-400',
                  )}
                >
                  {formatNumber(day.getDate())}
                </div>
                <div className="space-y-0.5">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      title={ev.title}
                      className={cn(
                        'rounded px-1.5 py-0.5 text-[10px] font-medium truncate',
                        ev.color === 'indigo'
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
                      )}
                    >
                      {ev.time && <span className="opacity-70 me-1 tabular-nums">{ev.time}</span>}
                      {ev.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="text-[10px] text-zinc-400 ps-1 tabular-nums">
                      {t('moreEventsCount', { count: formatNumber(dayEvents.length - 3) })}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
