import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

import { formatMoneyOptional } from './currency'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export type FormatLocale = 'en' | 'ar' | (string & {})

export interface FormatDateOptions {
  locale?:    FormatLocale
  dateStyle?: 'full' | 'long' | 'medium' | 'short'
  day?:       'numeric' | '2-digit'
  month?:     'numeric' | '2-digit' | 'short' | 'long' | 'narrow'
  year?:      'numeric' | '2-digit'
  hour?:      'numeric' | '2-digit'
  minute?:    'numeric' | '2-digit'
  timeZone?:  string
  dateOnly?:  boolean
  fallback?:  string
}

export interface FormatTimeOptions {
  locale?:   FormatLocale
  hour?:     'numeric' | '2-digit'
  minute?:   'numeric' | '2-digit'
  hour12?:   boolean
  timeZone?: string
  fallback?: string
}

export interface FormatNumberOptions {
  locale?:                FormatLocale
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  compact?:               boolean
  fallback?:              string
}

export interface FormatPercentOptions {
  locale?:                FormatLocale
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  /** Whether numeric input represents 0..100 percentage points ('percent', default) or 0..1 ('ratio'). */
  inputScale?:            'percent' | 'ratio'
  fallback?:              string
}

export type AreaUnit = 'sqm' | 'sqft'

export interface FormatAreaOptions {
  locale?:                FormatLocale
  unit?:                  AreaUnit
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  fallback?:              string
}

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const ISO_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/

function resolveDateLocale(locale: FormatLocale = 'en'): string {
  if (locale.includes('-')) return locale
  return locale.toLowerCase().startsWith('ar') ? 'ar-EG' : 'en-GB'
}

function resolveNumberLocale(locale: FormatLocale = 'en'): string {
  if (locale.includes('-')) return locale
  return locale.toLowerCase().startsWith('ar') ? 'ar-EG' : 'en-US'
}

function toFiniteNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(num) ? num : null
}

function resolveDateInput(
  input: string | Date | null | undefined,
  forceDateOnly = false,
): { date: Date; isDateOnly: boolean } | null {
  if (input === null || input === undefined || input === '') return null

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null
    return { date: input, isDateOnly: forceDateOnly }
  }

  const trimmed = input.trim()
  if (!trimmed) return null

  const exactMatch = DATE_ONLY_RE.exec(trimmed)
  if (exactMatch) {
    const year = Number(exactMatch[1])
    const month = Number(exactMatch[2])
    const day = Number(exactMatch[3])
    const utcDate = new Date(Date.UTC(year, month - 1, day))
    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      return null
    }
    return { date: utcDate, isDateOnly: true }
  }

  if (forceDateOnly) {
    const prefixMatch = ISO_PREFIX_RE.exec(trimmed)
    if (prefixMatch) {
      const year = Number(prefixMatch[1])
      const month = Number(prefixMatch[2])
      const day = Number(prefixMatch[3])
      const utcDate = new Date(Date.UTC(year, month - 1, day))
      if (
        utcDate.getUTCFullYear() === year &&
        utcDate.getUTCMonth() === month - 1 &&
        utcDate.getUTCDate() === day
      ) {
        return { date: utcDate, isDateOnly: true }
      }
      return null
    }
  }

  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) return null
  return { date: parsed, isDateOnly: false }
}

function unpackLocaleAndOptions<T extends { locale?: FormatLocale }>(
  localeOrOptions?: FormatLocale | T,
  explicitOptions?: T,
): T {
  if (typeof localeOrOptions === 'string') {
    return { ...(explicitOptions ?? ({} as T)), locale: localeOrOptions }
  }
  return { ...(localeOrOptions ?? ({} as T)), ...(explicitOptions ?? ({} as T)) }
}

/**
 * Formats currency when an explicit ISO 4217 code is provided.
 * If `currency` is omitted, formats as a locale-aware neutral number instead of
 * silently assuming EGP or AED. Prefer `formatMoney(amount, currency, options)`
 * from `@/lib/currency` in new code.
 */
export function formatCurrency(
  amount:   number | string | null | undefined,
  currency?: string | null,
  locale = 'en',
): string {
  return formatMoneyOptional(amount, currency, { locale })
}

/**
 * Formats a calendar date in the active locale.
 * Pure ISO date-only strings ('YYYY-MM-DD') and `dateOnly: true` values are formatted
 * in UTC so local browser offsets never shift calendar days by ±1.
 */
export function formatDate(
  date: string | Date | null | undefined,
  localeOrOptions: FormatLocale | FormatDateOptions = 'en',
  explicitOptions?: FormatDateOptions,
): string {
  const opts = unpackLocaleAndOptions(localeOrOptions, explicitOptions)
  const fallback = opts.fallback ?? '—'
  const resolved = resolveDateInput(date, opts.dateOnly)
  if (!resolved) return fallback

  const locale = resolveDateLocale(opts.locale ?? 'en')
  const timeZone = opts.timeZone ?? (resolved.isDateOnly ? 'UTC' : undefined)

  const formatOpts: Intl.DateTimeFormatOptions = opts.dateStyle
    ? { dateStyle: opts.dateStyle, ...(timeZone ? { timeZone } : {}) }
    : {
        day:   opts.day ?? 'numeric',
        month: opts.month ?? 'short',
        year:  opts.year ?? 'numeric',
        ...(timeZone ? { timeZone } : {}),
      }

  return new Intl.DateTimeFormat(locale, formatOpts).format(resolved.date)
}

/**
 * Formats a timestamp (date + time) in the active locale.
 */
export function formatDateTime(
  date: string | Date | null | undefined,
  localeOrOptions: FormatLocale | FormatDateOptions = 'en',
  explicitOptions?: FormatDateOptions,
): string {
  const opts = unpackLocaleAndOptions(localeOrOptions, explicitOptions)
  const fallback = opts.fallback ?? '—'
  const resolved = resolveDateInput(date, false)
  if (!resolved) return fallback

  const locale = resolveDateLocale(opts.locale ?? 'en')

  return new Intl.DateTimeFormat(locale, {
    day:    opts.day ?? 'numeric',
    month:  opts.month ?? 'short',
    year:   opts.year ?? 'numeric',
    hour:   opts.hour ?? '2-digit',
    minute: opts.minute ?? '2-digit',
    ...(opts.timeZone ? { timeZone: opts.timeZone } : {}),
  }).format(resolved.date)
}

/**
 * Formats the time portion of a timestamp in the active locale.
 */
export function formatTime(
  date: string | Date | null | undefined,
  localeOrOptions: FormatLocale | FormatTimeOptions = 'en',
  explicitOptions?: FormatTimeOptions,
): string {
  const opts = unpackLocaleAndOptions(localeOrOptions, explicitOptions)
  const fallback = opts.fallback ?? '—'
  const resolved = resolveDateInput(date, false)
  if (!resolved) return fallback

  const locale = resolveDateLocale(opts.locale ?? 'en')

  return new Intl.DateTimeFormat(locale, {
    hour:   opts.hour ?? '2-digit',
    minute: opts.minute ?? '2-digit',
    ...(opts.hour12 !== undefined ? { hour12: opts.hour12 } : {}),
    ...(opts.timeZone ? { timeZone: opts.timeZone } : {}),
  }).format(resolved.date)
}

export function formatRelative(
  date: string | Date | null | undefined,
  locale: FormatLocale = 'en',
  now: Date | number = new Date(),
): string {
  const resolved = resolveDateInput(date, false)
  if (!resolved) return '—'

  const baseMs = typeof now === 'number' ? now : now.getTime()
  const diff = (resolved.date.getTime() - baseMs) / 1000
  if (!Number.isFinite(diff)) return '—'

  const rtf = new Intl.RelativeTimeFormat(resolveNumberLocale(locale), { numeric: 'auto' })
  const abs = Math.abs(diff)
  if (abs < 60)       return rtf.format(Math.round(diff), 'second')
  if (abs < 3600)     return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400)    return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 2592000)  return rtf.format(Math.round(diff / 86400), 'day')
  if (abs < 31536000) return rtf.format(Math.round(diff / 2592000), 'month')
  return rtf.format(Math.round(diff / 31536000), 'year')
}

export function formatNumber(
  value: number | string | null | undefined,
  localeOrOptions: FormatLocale | FormatNumberOptions = 'en',
  explicitOptions?: FormatNumberOptions,
): string {
  const opts = unpackLocaleAndOptions(localeOrOptions, explicitOptions)
  const fallback = opts.fallback ?? '—'
  const numeric = toFiniteNumber(value)
  if (numeric === null) return fallback

  const locale = resolveNumberLocale(opts.locale ?? 'en')
  return new Intl.NumberFormat(locale, {
    notation: opts.compact ? 'compact' : 'standard',
    ...(opts.minimumFractionDigits !== undefined
      ? { minimumFractionDigits: opts.minimumFractionDigits }
      : {}),
    ...(opts.maximumFractionDigits !== undefined
      ? { maximumFractionDigits: opts.maximumFractionDigits }
      : {}),
  }).format(numeric)
}

export function formatPercent(
  value: number | string | null | undefined,
  localeOrOptions: FormatLocale | FormatPercentOptions = 'en',
  explicitOptions?: FormatPercentOptions,
): string {
  const opts = unpackLocaleAndOptions(localeOrOptions, explicitOptions)
  const fallback = opts.fallback ?? '—'
  const numeric = toFiniteNumber(value)
  if (numeric === null) return fallback

  const ratio = opts.inputScale === 'ratio' ? numeric : numeric / 100
  const locale = resolveNumberLocale(opts.locale ?? 'en')
  return new Intl.NumberFormat(locale, {
    style:                 'percent',
    minimumFractionDigits: opts.minimumFractionDigits ?? 0,
    maximumFractionDigits: opts.maximumFractionDigits ?? 1,
  }).format(ratio)
}

const AREA_UNIT_LABELS: Record<AreaUnit, { en: string; ar: string }> = {
  sqm:  { en: 'm²', ar: 'م²' },
  sqft: { en: 'sq ft', ar: 'قدم²' },
}

/**
 * Formats an area value with its localized unit label without converting between m² and sq ft.
 */
export function formatArea(
  area: number | string | null | undefined,
  localeOrOptions: FormatLocale | FormatAreaOptions = 'en',
  explicitOptions?: FormatAreaOptions,
): string {
  const opts = unpackLocaleAndOptions(localeOrOptions, explicitOptions)
  const fallback = opts.fallback ?? '—'
  const numeric = toFiniteNumber(area)
  if (numeric === null) return fallback

  const locale = opts.locale ?? 'en'
  const unit: AreaUnit = opts.unit ?? 'sqm'
  const formatted = formatNumber(numeric, locale, {
    minimumFractionDigits: opts.minimumFractionDigits,
    maximumFractionDigits: opts.maximumFractionDigits ?? 2,
  })
  const unitLabel = locale.toLowerCase().startsWith('ar')
    ? AREA_UNIT_LABELS[unit].ar
    : AREA_UNIT_LABELS[unit].en

  return `${formatted} ${unitLabel}`
}

const YEAR_MONTH_RE = /^(\d{4})-(\d{2})$/
const YEAR_QUARTER_RE = /^(\d{4})-Q([1-4])$/

/**
 * Formats chart bucket labels (`YYYY-MM`, `YYYY-MM-DD`, `YYYY-Q#`) in the active locale
 * without timezone drift.
 */
export function formatChartPeriod(
  period: string | null | undefined,
  locale: FormatLocale = 'en',
): string {
  if (!period) return '—'
  const trimmed = period.trim()
  if (!trimmed) return '—'

  const monthMatch = YEAR_MONTH_RE.exec(trimmed)
  if (monthMatch) {
    const year = Number(monthMatch[1])
    const month = Number(monthMatch[2])
    if (month >= 1 && month <= 12) {
      const utcDate = new Date(Date.UTC(year, month - 1, 1))
      return new Intl.DateTimeFormat(resolveDateLocale(locale), {
        month:    'short',
        year:     'numeric',
        timeZone: 'UTC',
      }).format(utcDate)
    }
  }

  if (DATE_ONLY_RE.test(trimmed)) {
    return formatDate(trimmed, {
      locale,
      month:    'short',
      day:      'numeric',
      dateOnly: true,
    })
  }

  const quarterMatch = YEAR_QUARTER_RE.exec(trimmed)
  if (quarterMatch) {
    const year = formatNumber(Number(quarterMatch[1]), locale).replace(/[٬,]/g, '')
    const quarter = formatNumber(Number(quarterMatch[2]), locale)
    return locale.toLowerCase().startsWith('ar')
      ? `الربع ${quarter} ${year}`
      : `Q${quarter} ${year}`
  }

  return trimmed
}

export function initials(firstName?: string | null, lastName?: string | null): string {
  const f = firstName?.[0]?.toUpperCase() ?? ''
  const l = lastName?.[0]?.toUpperCase() ?? ''
  return f + l || '?'
}
