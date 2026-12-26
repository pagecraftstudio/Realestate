import { PreviewOnly } from '@/components/shared/preview-only'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { CheckCircle2, ShieldCheck } from 'lucide-react'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import { buildPublicMetadata } from '@/lib/seo'
import { DemoForm } from '@/components/marketing/demo-form'

interface PageProps {
  params: { locale: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketingSite' })

  return buildPublicMetadata({
    locale,
    path: 'contact',
    title: t('meta.contactTitle'),
    description: t('meta.contactDescription'),
    brandName: t('brandWordmark'),
  })
}

export default async function ContactPage({ params }: PageProps) {
  if (!isSupportedLocale(params.locale)) {
    notFound()
  }

  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketingSite' })
  const tc = (k: string) => t(`contactPage.${k}`)

  const expectations = [
    tc('expect.one'),
    tc('expect.two'),
    tc('expect.three'),
    tc('expect.four'),
  ]

  return (
    <div className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            {tc('kicker')}
          </span>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            {tc('title')}
          </h1>
          <p className="mt-4 text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
            {tc('subtitle')}
          </p>
        </div>

        {/* Two-Column Grid: What to expect & Demo Form */}
        <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* What to expect sidebar */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
              <h2 className="text-lg font-bold text-foreground">{tc('expectTitle')}</h2>
              <ul className="mt-5 space-y-4">
                {expectations.map((exp, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-xs text-foreground sm:text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>{exp}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-surface p-6 text-xs text-muted-foreground sm:p-8">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Enterprise Data Privacy</span>
              </div>
              <p className="mt-2 leading-relaxed">
                Your portfolio details, staff counts, and contact records remain strictly confidential and are never shared or published.
              </p>
            </div>
          </div>

          {/* Form column */}
          <div className="lg:col-span-7">
            <PreviewOnly><DemoForm /></PreviewOnly>
          </div>
        </div>
      </div>
    </div>
  )
}
