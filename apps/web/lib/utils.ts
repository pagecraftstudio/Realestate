import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

import { formatMoneyOptional } from './currency'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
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

export function formatDate(date: string | Date, locale = 'en'): string {
  const resolved = locale.includes('-') ? locale : locale.startsWith('ar') ? 'ar-EG' : 'en-GB'
  return new Intl.DateTimeFormat(resolved, {
    day:   'numeric',
    month: 'short',
    year:  'numeric',
  }).format(new Date(date))
}

export function formatRelative(date: string | Date, locale = 'en'): string {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const diff = (new Date(date).getTime() - Date.now()) / 1000
  if (Math.abs(diff) < 60)  return rtf.format(Math.round(diff), 'second')
  if (Math.abs(diff) < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (Math.abs(diff) < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  return rtf.format(Math.round(diff / 86400), 'day')
}

export function initials(firstName?: string | null, lastName?: string | null): string {
  const f = firstName?.[0]?.toUpperCase() ?? ''
  const l = lastName?.[0]?.toUpperCase() ?? ''
  return f + l || '?'
}
