import { PreviewOnly } from '@/components/shared/preview-only'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import { buildPublicMetadata } from '@/lib/seo'
import { CustomerAuthForm } from '@/components/modules/customer/customer-auth-form'

interface PageProps {
  params: { locale: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketplace.auth' })
  const tBrand = await getTranslations({ locale, namespace: 'marketingSite' })
  return buildPublicMetadata({
    locale,
    path: 'register',
    title: t('registerTitle'),
    description: t('registerSubtitle'),
    brandName: tBrand('brandWordmark'),
    noIndex: true,
  })
}

export default function CustomerRegisterPage({ params }: PageProps) {
  if (!isSupportedLocale(params.locale)) notFound()
  return <PreviewOnly><CustomerAuthForm locale={params.locale as Locale} mode="register" /></PreviewOnly>
}
