import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import {
  Users,
  Building2,
  Receipt,
  BarChart3,
  Check,
  ArrowRight,
} from 'lucide-react'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import { buildPublicMetadata } from '@/lib/seo'

interface PageProps {
  params: { locale: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketingSite' })

  return buildPublicMetadata({
    locale,
    path: 'features',
    title: t('meta.featuresTitle'),
    description: t('meta.featuresDescription'),
    brandName: t('brandWordmark'),
  })
}

export default async function FeaturesPage({ params }: PageProps) {
  if (!isSupportedLocale(params.locale)) {
    notFound()
  }

  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketingSite' })
  const tf = (k: string) => t(`featuresPage.${k}`)

  const featureGroups = [
    {
      icon: Users,
      color: 'text-primary bg-primary/10',
      title: tf('crm.title'),
      desc: tf('crm.description'),
      items: [
        tf('crm.items.one'),
        tf('crm.items.two'),
        tf('crm.items.three'),
        tf('crm.items.four'),
      ],
    },
    {
      icon: Building2,
      color: 'text-info bg-info/10',
      title: tf('inventory.title'),
      desc: tf('inventory.description'),
      items: [
        tf('inventory.items.one'),
        tf('inventory.items.two'),
        tf('inventory.items.three'),
        tf('inventory.items.four'),
      ],
    },
    {
      icon: Receipt,
      color: 'text-warning bg-warning/10',
      title: tf('finance.title'),
      desc: tf('finance.description'),
      items: [
        tf('finance.items.one'),
        tf('finance.items.two'),
        tf('finance.items.three'),
        tf('finance.items.four'),
      ],
    },
    {
      icon: BarChart3,
      color: 'text-success bg-success/10',
      title: tf('intelligence.title'),
      desc: tf('intelligence.description'),
      items: [
        tf('intelligence.items.one'),
        tf('intelligence.items.two'),
        tf('intelligence.items.three'),
        tf('intelligence.items.four'),
      ],
    },
  ]

  return (
    <div className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            {tf('kicker')}
          </span>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            {tf('title')}
          </h1>
          <p className="mt-4 text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
            {tf('subtitle')}
          </p>
        </div>

        {/* Feature Groups */}
        <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-2">
          {featureGroups.map((group, idx) => {
            const Icon = group.icon
            return (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${group.color}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h2 className="text-lg font-semibold text-foreground">{group.title}</h2>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{group.desc}</p>

                  <ul className="mt-6 space-y-3 border-t border-border pt-6">
                    {group.items.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs text-foreground sm:text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>

        {/* CTA */}
        <div className="mt-16 rounded-xl border border-border bg-surface p-8 text-center sm:p-12">
          <h2 className="text-2xl font-bold text-foreground">{t('ctaBand.title')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
            {t('ctaBand.subtitle')}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/${locale}/contact`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <span>{t('ctaBand.cta')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
