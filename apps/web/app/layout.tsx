import type { Metadata } from 'next'
import { Inter, Tajawal } from 'next/font/google'
import { getLocale, getMessages, getTranslations } from 'next-intl/server'
import { ThemeProvider } from 'next-themes'
import { AblajIntlProvider } from '@/components/shared/intl-provider'
import { QueryProvider } from '@/components/shared/query-provider'
import { Toaster } from '@/components/ui/toaster'
import { getLocaleDirection, resolveLocale } from '@/i18n/config'
import { getSiteUrl } from '@/lib/seo'
import './globals.css'

const inter = Inter({
  subsets:  ['latin'],
  weight:   ['400', '500', '600', '700'],
  variable: '--font-inter',
  display:  'swap',
  adjustFontFallback: false,
})

const tajawal = Tajawal({
  subsets:  ['arabic', 'latin'],
  weight:   ['400', '500', '700', '800'],
  variable: '--font-tajawal',
  display:  'swap',
  adjustFontFallback: false,
})

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveLocale(await getLocale())
  const tShell = await getTranslations('shell')

  const title = tShell('metaTitle')
  const description = tShell('metaDescription')
  const brand = locale === 'ar' ? tShell('brandArabic') : tShell('brandName')

  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default:  title,
      template: `%s | ${brand}`,
    },
    description,
    openGraph: {
      title,
      description,
      siteName: brand,
      locale:   locale === 'ar' ? 'ar_EG' : 'en_US',
      type:     'website',
    },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale   = resolveLocale(await getLocale())
  const messages = await getMessages()
  const dir      = getLocaleDirection(locale)

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${inter.variable} ${tajawal.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <AblajIntlProvider locale={locale} messages={messages}>
            <QueryProvider>
              {children}
              <Toaster />
            </QueryProvider>
          </AblajIntlProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
