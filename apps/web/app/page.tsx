import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { isSupportedLocale } from '@/i18n/config'
import { companySiteFor } from '@/lib/marketplace-server'

export default async function RootPage() {
  const slug = await companySiteFor(headers().get('host') ?? '')
  const home = (locale: string) => (slug ? `/${locale}/marketplace/organizations/${slug}` : `/${locale}`)

  const cookieLocale = cookies().get('locale')?.value
  if (isSupportedLocale(cookieLocale)) {
    redirect(home(cookieLocale))
  }

  const acceptLanguage = headers().get('accept-language')?.toLowerCase() ?? ''
  if (acceptLanguage.startsWith('ar') || acceptLanguage.includes(',ar')) {
    redirect(home('ar'))
  }

  redirect(home('en'))
}
