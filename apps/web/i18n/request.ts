import { getRequestConfig } from 'next-intl/server'
import { cookies } from 'next/headers'
import {
  defaultLocale,
  getIntlMessageFallback,
  handleIntlError,
  locales,
  resolveLocale,
  type Locale,
} from './config'

export { defaultLocale, locales, type Locale }

export default getRequestConfig(async () => {
  const cookieStore = cookies()
  const rawLocale = cookieStore.get('locale')?.value
  const locale = resolveLocale(rawLocale)

  return {
    locale,
    messages: (await import(`./${locale}.json`)).default,
    onError: handleIntlError,
    getMessageFallback: getIntlMessageFallback,
  }
})
