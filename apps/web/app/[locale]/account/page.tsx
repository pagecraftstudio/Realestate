import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import { buildPublicMetadata } from '@/lib/seo'
import { CustomerPortalClient } from '@/components/modules/customer/customer-portal-client'
import { Alert } from '@/components/ui/alert'

interface PageProps {
  params: { locale: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'customerPortal' })
  const tBrand = await getTranslations({ locale, namespace: 'marketingSite' })
  return buildPublicMetadata({
    locale,
    path: 'account',
    title: t('title'),
    description: t('subtitle'),
    brandName: tBrand('brandWordmark'),
    noIndex: true,
  })
}

export default async function LocalizedCustomerAccountPage({ params }: PageProps) {
  if (!isSupportedLocale(params.locale)) notFound()
  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketplace' })

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Alert tone="info" className="flex-1 min-w-[260px]">
          {t('portalNotice')}
        </Alert>
        <div className="flex items-center gap-2 text-xs">
          <Link
            href={`/${locale}/login`}
            prefetch={false}
            className="rounded-md border border-border bg-surface px-3 py-2 font-medium text-foreground hover:bg-muted"
          >
            {t('auth.loginTitle')}
          </Link>
          <Link
            href={`/${locale}/marketplace`}
            prefetch={false}
            className="rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground hover:bg-primary/90"
          >
            {t('actions.backToMarketplace')}
          </Link>
        </div>
      </div>

      <CustomerPortalClient />
    </div>
  )
}
