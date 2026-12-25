import { getRequestConfig } from 'next-intl/server'
import { cookies, headers } from 'next/headers'
import {
  defaultLocale,
  getIntlMessageFallback,
  handleIntlError,
  isSupportedLocale,
  locales,
  resolveLocale,
  type Locale,
} from './config'

export { defaultLocale, locales, type Locale }

export default getRequestConfig(async () => {
  const headerLocale = headers().get('x-ablaj-locale')
  const rawLocale = isSupportedLocale(headerLocale)
    ? headerLocale
    : cookies().get('locale')?.value
  const locale = resolveLocale(rawLocale)

  return {
    locale,
    messages: (await import(`./${locale}.json`)).default,
    onError: handleIntlError,
    getMessageFallback: getIntlMessageFallback,
  }
})
