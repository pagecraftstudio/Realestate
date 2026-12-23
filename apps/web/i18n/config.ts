import { IntlErrorCode, type IntlError } from 'next-intl'

export type Locale = 'en' | 'ar'
export const locales: readonly Locale[] = ['en', 'ar'] as const
export const defaultLocale: Locale = 'en'

export function isSupportedLocale(rawLocale: string | null | undefined): rawLocale is Locale {
  return rawLocale === 'en' || rawLocale === 'ar'
}

/**
 * Resolves an untrusted cookie/input locale string safely to 'en' or 'ar'.
 */
export function resolveLocale(rawLocale?: string | null): Locale {
  if (typeof rawLocale !== 'string') return defaultLocale
  const normalized = rawLocale.trim().toLowerCase()
  return isSupportedLocale(normalized) ? normalized : defaultLocale
}

export function getLocaleDirection(locale: string | null | undefined): 'rtl' | 'ltr' {
  return resolveLocale(locale) === 'ar' ? 'rtl' : 'ltr'
}

/**
 * Safe next-intl error handler:
 * - Warns in non-production on missing messages instead of crashing renders.
 * - Logs unexpected Intl/formatting errors via console.error so real issues are never swallowed.
 */
export function handleIntlError(error: IntlError): void {
  if (error.code === IntlErrorCode.MISSING_MESSAGE) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[i18n] Missing translation message:', error.message)
    }
    return
  }
  if (error.code === IntlErrorCode.ENVIRONMENT_FALLBACK) {
    return
  }
  console.error('[i18n] Localization error:', error)
}

/**
 * Prevents raw internal translation keys (e.g. "namespace.someKey") from leaking into UI text.
 */
export function getIntlMessageFallback({
  error,
}: {
  error: IntlError
  key: string
  namespace?: string
}): string {
  if (
    error.code === IntlErrorCode.MISSING_MESSAGE ||
    error.code === IntlErrorCode.INSUFFICIENT_PATH ||
    error.code === IntlErrorCode.INVALID_MESSAGE
  ) {
    return '—'
  }
  return '—'
}
