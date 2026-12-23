'use client'

import { useMemo } from 'react'
import { useLocale } from 'next-intl'
import { getLocaleDirection, resolveLocale } from '@/i18n/config'
import {
  formatAmount,
  formatMoney,
  formatMoneyOptional,
  type FormatMoneyOptions,
} from '@/lib/currency'
import {
  formatArea,
  formatChartPeriod,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelative,
  formatTime,
  type FormatAreaOptions,
  type FormatDateOptions,
  type FormatNumberOptions,
  type FormatPercentOptions,
  type FormatTimeOptions,
} from '@/lib/utils'

/**
 * Convenience React hook binding all ABLAJ date, number, percent, area, and currency
 * formatters to the current next-intl locale.
 */
export function useFormatters() {
  const rawLocale = useLocale()
  const locale = resolveLocale(rawLocale)
  const dir = getLocaleDirection(locale)

  return useMemo(
    () => ({
      locale,
      dir,
      formatDate: (date: string | Date | null | undefined, options?: FormatDateOptions) =>
        formatDate(date, { locale, ...options }),
      formatDateTime: (date: string | Date | null | undefined, options?: FormatDateOptions) =>
        formatDateTime(date, { locale, ...options }),
      formatTime: (date: string | Date | null | undefined, options?: FormatTimeOptions) =>
        formatTime(date, { locale, ...options }),
      formatChartPeriod: (period: string | null | undefined) =>
        formatChartPeriod(period, locale),
      formatRelative: (date: string | Date | null | undefined, now?: Date | number) =>
        formatRelative(date, locale, now),
      formatNumber: (value: number | string | null | undefined, options?: FormatNumberOptions) =>
        formatNumber(value, { locale, ...options }),
      formatPercent: (value: number | string | null | undefined, options?: FormatPercentOptions) =>
        formatPercent(value, { locale, ...options }),
      formatArea: (area: number | string | null | undefined, options?: FormatAreaOptions) =>
        formatArea(area, { locale, ...options }),
      formatMoney: (
        amount: number | string | null | undefined,
        currency: string,
        options?: FormatMoneyOptions,
      ) => formatMoney(amount, currency, { locale, ...options }),
      formatAmount: (amount: number | string | null | undefined, options?: FormatMoneyOptions) =>
        formatAmount(amount, { locale, ...options }),
      formatMoneyOptional: (
        amount: number | string | null | undefined,
        currency?: string | null,
        options?: FormatMoneyOptions,
      ) => formatMoneyOptional(amount, currency, { locale, ...options }),
    }),
    [locale, dir],
  )
}
