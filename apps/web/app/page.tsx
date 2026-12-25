import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { isSupportedLocale } from '@/i18n/config'

export default function RootPage() {
  const cookieLocale = cookies().get('locale')?.value
  if (isSupportedLocale(cookieLocale)) {
    redirect(`/${cookieLocale}`)
  }

  const acceptLanguage = headers().get('accept-language')?.toLowerCase() ?? ''
  if (acceptLanguage.startsWith('ar') || acceptLanguage.includes(',ar')) {
    redirect('/ar')
  }

  redirect('/en')
}
