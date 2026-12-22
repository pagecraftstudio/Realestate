/**
 * Centralized, organization-aware currency formatting utility for ABLAJ.
 *
 * Contract reality (verified Phase 1):
 *   - Prisma `Organization.currency` defaults to `'AED'`.
 *   - `/api/v1/auth/me` currently returns `{ id, name, slug, plan }` and does NOT include `currency`.
 *   - `/api/v1/settings/org` is referenced by `use-settings.ts`, but no corresponding Fastify route
 *     exists under `apps/api/src/modules/` yet.
 *
 * Therefore, callers MUST pass an explicit ISO 4217 currency code whenever it is known (for example,
 * from a Contract record or future org-currency contract). When currency is unavailable, use
 * `formatAmount()` so the UI never silently labels an amount with the wrong currency symbol.
 */

export const SUPPORTED_CURRENCIES = [
  'EGP',
  'AED',
  'SAR',
  'QAR',
  'KWD',
  'BHD',
  'OMR',
  'USD',
  'EUR',
] as const

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number]
export type CurrencyLocale = 'en' | 'ar' | (string & {})

export interface FormatMoneyOptions {
  locale?:                CurrencyLocale
  maximumFractionDigits?: number
  minimumFractionDigits?: number
  compact?:               boolean
  fallback?:              string
}

const DEFAULT_LOCALE_BY_CURRENCY: Record<string, { en: string; ar: string }> = {
  EGP: { en: 'en-EG', ar: 'ar-EG' },
  AED: { en: 'en-AE', ar: 'ar-AE' },
  SAR: { en: 'en-SA', ar: 'ar-SA' },
  QAR: { en: 'en-QA', ar: 'ar-QA' },
  KWD: { en: 'en-KW', ar: 'ar-KW' },
  BHD: { en: 'en-BH', ar: 'ar-BH' },
  OMR: { en: 'en-OM', ar: 'ar-OM' },
  USD: { en: 'en-US', ar: 'ar-EG' },
  EUR: { en: 'en-IE', ar: 'ar-EG' },
}

const ISO_CURRENCY_RE = /^[A-Z]{3}$/

export function isValidCurrencyCode(currency: string | null | undefined): currency is string {
  if (typeof currency !== 'string') return false
  return ISO_CURRENCY_RE.test(currency.trim().toUpperCase())
}

function toFiniteNumber(amount: number | string | null | undefined): number | null {
  if (amount === null || amount === undefined || amount === '') return null
  const num = typeof amount === 'number' ? amount : Number(amount)
  return Number.isFinite(num) ? num : null
}

export function resolveCurrencyLocale(currency: string | null | undefined, locale: CurrencyLocale = 'en'): string {
  const normalized = currency?.trim().toUpperCase()
  const baseLang: 'en' | 'ar' = locale.toLowerCase().startsWith('ar') ? 'ar' : 'en'

  // Preserve explicit BCP 47 regional locales (e.g. 'en-GB', 'ar-SA')
  if (locale.includes('-')) return locale

  if (normalized && DEFAULT_LOCALE_BY_CURRENCY[normalized]) {
    return DEFAULT_LOCALE_BY_CURRENCY[normalized][baseLang]
  }
  return baseLang === 'ar' ? 'ar-EG' : 'en-US'
}

/**
 * Formats an amount using an explicit ISO 4217 currency code.
 * Never silently guesses EGP or AED when `currency` is invalid or missing.
 */
export function formatMoney(
  amount:   number | string | null | undefined,
  currency: string,
  options:  FormatMoneyOptions = {},
): string {
  const {
    locale = 'en',
    maximumFractionDigits = 0,
    minimumFractionDigits,
    compact = false,
    fallback = '—',
  } = options

  const numeric = toFiniteNumber(amount)
  if (numeric === null) return fallback

  const normalizedCurrency = currency.trim().toUpperCase()
  if (!isValidCurrencyCode(normalizedCurrency)) {
    return formatAmount(numeric, { locale, maximumFractionDigits, minimumFractionDigits, compact, fallback })
  }

  const resolvedLocale = resolveCurrencyLocale(normalizedCurrency, locale)

  try {
    return new Intl.NumberFormat(resolvedLocale, {
      style:                 'currency',
      currency:              normalizedCurrency,
      notation:              compact ? 'compact' : 'standard',
      maximumFractionDigits: compact ? 1 : maximumFractionDigits,
      ...(minimumFractionDigits !== undefined ? { minimumFractionDigits } : {}),
    }).format(numeric)
  } catch {
    return `${formatAmount(numeric, { locale, maximumFractionDigits, minimumFractionDigits, compact, fallback })} ${normalizedCurrency}`
  }
}

/**
 * Formats a numeric monetary value WITHOUT attaching a currency symbol.
 * Use when organization currency is not yet available from the backend contract.
 */
export function formatAmount(
  amount:  number | string | null | undefined,
  options: FormatMoneyOptions = {},
): string {
  const {
    locale = 'en',
    maximumFractionDigits = 0,
    minimumFractionDigits,
    compact = false,
    fallback = '—',
  } = options

  const numeric = toFiniteNumber(amount)
  if (numeric === null) return fallback

  const resolvedLocale = locale.includes('-')
    ? locale
    : locale.toLowerCase().startsWith('ar')
      ? 'ar-EG'
      : 'en-US'

  return new Intl.NumberFormat(resolvedLocale, {
    notation:              compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 1 : maximumFractionDigits,
    ...(minimumFractionDigits !== undefined ? { minimumFractionDigits } : {}),
  }).format(numeric)
}

/**
 * Helper for records that carry an optional explicit currency code.
 * Uses `formatMoney` when a valid currency is provided, otherwise falls back
 * to currency-neutral `formatAmount` rather than assuming EGP or AED.
 */
export function formatMoneyOptional(
  amount:   number | string | null | undefined,
  currency?: string | null,
  options:  FormatMoneyOptions = {},
): string {
  if (isValidCurrencyCode(currency)) {
    return formatMoney(amount, currency, options)
  }
  return formatAmount(amount, options)
}
