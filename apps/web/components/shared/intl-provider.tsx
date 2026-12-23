'use client'

import { useEffect, type ReactNode } from 'react'
import { NextIntlClientProvider, type AbstractIntlMessages } from 'next-intl'
import {
  getIntlMessageFallback,
  getLocaleDirection,
  handleIntlError,
  type Locale,
} from '@/i18n/config'

interface AblajIntlProviderProps {
  locale:   Locale
  messages: AbstractIntlMessages
  children: ReactNode
}

/**
 * Client-side NextIntl provider carrying safe missing-message fallback/error handlers
 * across the RSC boundary and keeping <html lang/dir> synchronized with the active locale.
 */
export function AblajIntlProvider({ locale, messages, children }: AblajIntlProviderProps) {
  useEffect(() => {
    const dir = getLocaleDirection(locale)
    if (document.documentElement.lang !== locale) {
      document.documentElement.lang = locale
    }
    if (document.documentElement.dir !== dir) {
      document.documentElement.dir = dir
    }
  }, [locale])

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={messages}
      onError={handleIntlError}
      getMessageFallback={getIntlMessageFallback}
    >
      {children}
    </NextIntlClientProvider>
  )
}
