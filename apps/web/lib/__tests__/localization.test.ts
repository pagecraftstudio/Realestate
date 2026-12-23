import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createTranslator, IntlError, IntlErrorCode } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import {
  getIntlMessageFallback,
  getLocaleDirection,
  handleIntlError,
  resolveLocale,
} from '@/i18n/config'
import {
  formatAmount,
  formatMoney,
  formatMoneyOptional,
} from '@/lib/currency'
import {
  formatArea,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelative,
  formatTime,
} from '@/lib/utils'

const enMessages = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../i18n/en.json'), 'utf8'),
) as Record<string, unknown>

const arMessages = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../i18n/ar.json'), 'utf8'),
) as Record<string, unknown>

function collectLeaves(obj: Record<string, unknown>, prefix = '', out: Record<string, string> = {}) {
  for (const [key, val] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      collectLeaves(val as Record<string, unknown>, full, out)
    } else {
      out[full] = String(val)
    }
  }
  return out
}

function placeholdersOf(text: string): string[] {
  return [...text.matchAll(/\{([a-zA-Z0-9_]+)(?:[,}])/g)].map((m) => m[1]).sort()
}

describe('i18n dictionary & config behavior', () => {
  it('resolves valid locales and falls back invalid cookies to English LTR', () => {
    expect(resolveLocale('en')).toBe('en')
    expect(resolveLocale('ar')).toBe('ar')
    expect(resolveLocale('AR')).toBe('ar')
    expect(resolveLocale('fr')).toBe('en')
    expect(resolveLocale('')).toBe('en')
    expect(resolveLocale(undefined)).toBe('en')

    expect(getLocaleDirection('ar')).toBe('rtl')
    expect(getLocaleDirection('en')).toBe('ltr')
    expect(getLocaleDirection('de')).toBe('ltr')
  })

  it('maintains 100% key, non-empty, and placeholder parity between en.json and ar.json', () => {
    const enLeaves = collectLeaves(enMessages)
    const arLeaves = collectLeaves(arMessages)

    expect(Object.keys(enLeaves).sort()).toEqual(Object.keys(arLeaves).sort())

    for (const [key, enVal] of Object.entries(enLeaves)) {
      const arVal = arLeaves[key]
      expect(enVal.trim().length, `Empty en value at ${key}`).toBeGreaterThan(0)
      expect(arVal?.trim().length ?? 0, `Empty ar value at ${key}`).toBeGreaterThan(0)
      expect(placeholdersOf(enVal), `Placeholder mismatch at ${key}`).toEqual(placeholdersOf(arVal ?? ''))
    }

    expect(enLeaves['units.price']).toBe('Price')
    expect(arLeaves['units.price']).toBe('السعر')
  })

  it('handles missing translations without exposing raw keys and logs non-missing errors', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const t = createTranslator({
      locale: 'ar',
      messages: arMessages as never,
      onError: handleIntlError,
      getMessageFallback: getIntlMessageFallback,
    })

    const missingResult = t('common.doesNotExistYet' as never)
    expect(missingResult).toBe('—')
    expect(missingResult).not.toContain('doesNotExistYet')
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(errSpy).not.toHaveBeenCalled()

    handleIntlError(new IntlError(IntlErrorCode.FORMATTING_ERROR, 'bad format'))
    expect(errSpy).toHaveBeenCalledTimes(1)

    warnSpy.mockRestore()
    errSpy.mockRestore()
  })
})

describe('locale-aware formatting helpers', () => {
  it('formats date-only ISO strings safely without shifting day across timezones', () => {
    const enDay = formatDate('2026-05-15', 'en')
    const arDay = formatDate('2026-05-15', 'ar')

    expect(enDay).toContain('15')
    expect(enDay).toContain('2026')
    expect(arDay).toContain('١٥')
    expect(arDay).toContain('٢٠٢٦')

    // Explicit dateOnly prevents midnight UTC values from shifting to previous local day
    const midnightIso = formatDate('2026-05-15T00:00:00.000Z', {
      locale:   'en',
      dateOnly: true,
    })
    expect(midnightIso).toContain('15')

    expect(formatDate(null, 'en')).toBe('—')
    expect(formatDate('not-a-date', 'ar')).toBe('—')
  })

  it('formats timestamps, times, and relative dates in English and Arabic', () => {
    const ts = '2026-05-15T14:30:00.000Z'
    const dtEn = formatDateTime(ts, { locale: 'en', timeZone: 'UTC' })
    const dtAr = formatDateTime(ts, { locale: 'ar', timeZone: 'UTC' })
    const tmEn = formatTime(ts, { locale: 'en', timeZone: 'UTC' })
    const tmAr = formatTime(ts, { locale: 'ar', timeZone: 'UTC' })

    expect(dtEn).toContain('15')
    expect(dtEn).toContain('14:30')
    expect(dtAr).toContain('١٥')
    expect(tmEn).toBe('14:30')
    expect(tmAr.length).toBeGreaterThan(0)

    const now = new Date('2026-05-15T12:00:00.000Z')
    const twoHoursAgo = '2026-05-15T10:00:00.000Z'
    expect(formatRelative(twoHoursAgo, 'en', now)).toContain('2 hours ago')
    expect(formatRelative(twoHoursAgo, 'ar', now)).toContain('ساعتين')
    expect(formatRelative(undefined, 'ar', now)).toBe('—')
  })

  it('formats numbers and percentages for English and Arabic locales', () => {
    expect(formatNumber(123456.78, 'en')).toBe('123,456.78')
    expect(formatNumber(123456.78, 'ar')).toBe('١٢٣٬٤٥٦٫٧٨')
    expect(formatNumber('', 'ar')).toBe('—')

    expect(formatPercent(12.5, 'en')).toBe('12.5%')
    expect(formatPercent(0.125, { locale: 'en', inputScale: 'ratio' })).toBe('12.5%')
    expect(formatPercent(12.5, 'ar')).toContain('١٢٫٥')
  })

  it('formats explicit currencies and stays currency-neutral when currency is unknown', () => {
    const explicitEn = formatMoney(2500000, 'AED', { locale: 'en' })
    const explicitAr = formatMoney(2500000, 'SAR', { locale: 'ar' })
    expect(explicitEn).toContain('AED')
    expect(explicitEn).toContain('2,500,000')
    expect(explicitAr).toContain('٢٬٥٠٠٬٠٠٠')

    // Unknown currency must NEVER guess EGP or AED
    const neutralEn = formatMoneyOptional(1500000, undefined, { locale: 'en' })
    const neutralAr = formatCurrency(1500000, null, 'ar')
    expect(neutralEn).toBe(formatAmount(1500000, { locale: 'en' }))
    expect(neutralEn).not.toMatch(/AED|EGP|SAR|USD/)
    expect(neutralAr).toBe(formatAmount(1500000, { locale: 'ar' }))
    expect(neutralAr).not.toMatch(/AED|EGP|ج\.م|د\.إ/)
  })

  it('formats areas with localized units without silently converting sqm/sqft', () => {
    expect(formatArea(185.5, 'en')).toBe('185.5 m²')
    expect(formatArea(185.5, 'ar')).toBe('١٨٥٫٥ م²')
    expect(formatArea(1990, { locale: 'en', unit: 'sqft' })).toBe('1,990 sq ft')
    expect(formatArea(1990, { locale: 'ar', unit: 'sqft' })).toBe('١٬٩٩٠ قدم²')
    expect(formatArea(null, 'ar')).toBe('—')
  })
})
