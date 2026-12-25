import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import {
  ShieldAlert,
  Check,
  ArrowRight,
} from 'lucide-react'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import {
  buildPublicMetadata,
  buildFaqJsonLd,
  serializeJsonLd,
} from '@/lib/seo'
import { FaqAccordion } from '@/components/marketing/faq-accordion'

interface PageProps {
  params: { locale: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketingSite' })

  return buildPublicMetadata({
    locale,
    path: 'pricing',
    title: t('meta.pricingTitle'),
    description: t('meta.pricingDescription'),
    brandName: t('brandWordmark'),
  })
}

export default async function PricingPage({ params }: PageProps) {
  if (!isSupportedLocale(params.locale)) {
    notFound()
  }

  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketingSite' })
  const tp = (k: string) => t(`pricingPage.${k}`)

  const faqItems = [
    { question: tp('faq.q1'), answer: tp('faq.a1') },
    { question: tp('faq.q2'), answer: tp('faq.a2') },
    { question: tp('faq.q3'), answer: tp('faq.a3') },
    { question: tp('faq.q4'), answer: tp('faq.a4') },
  ]
  const faqJsonLd = buildFaqJsonLd(faqItems)

  const tiers = [
    {
      name: tp('tiers.foundation.name'),
      tagline: tp('tiers.foundation.tagline'),
      price: tp('tiers.foundation.priceLabel'),
      cta: tp('tiers.foundation.cta'),
      highlight: false,
      features: [
        tp('tiers.foundation.features.one'),
        tp('tiers.foundation.features.two'),
        tp('tiers.foundation.features.three'),
        tp('tiers.foundation.features.four'),
      ],
    },
    {
      name: tp('tiers.operations.name'),
      tagline: tp('tiers.operations.tagline'),
      price: tp('tiers.operations.priceLabel'),
      cta: tp('tiers.operations.cta'),
      highlight: true,
      features: [
        tp('tiers.operations.features.one'),
        tp('tiers.operations.features.two'),
        tp('tiers.operations.features.three'),
        tp('tiers.operations.features.four'),
        tp('tiers.operations.features.five'),
      ],
    },
    {
      name: tp('tiers.enterprise.name'),
      tagline: tp('tiers.enterprise.tagline'),
      price: tp('tiers.enterprise.priceLabel'),
      cta: tp('tiers.enterprise.cta'),
      highlight: false,
      features: [
        tp('tiers.enterprise.features.one'),
        tp('tiers.enterprise.features.two'),
        tp('tiers.enterprise.features.three'),
        tp('tiers.enterprise.features.four'),
      ],
    },
  ]

  const comparisonRows = [
    { label: tp('comparisonRows.crm'), f: true, o: true, e: true },
    { label: tp('comparisonRows.inventory'), f: true, o: true, e: true },
    { label: tp('comparisonRows.bilingual'), f: true, o: true, e: true },
    { label: tp('comparisonRows.finance'), f: false, o: true, e: true },
    { label: tp('comparisonRows.analytics'), f: false, o: true, e: true },
    { label: tp('comparisonRows.publishing'), f: false, o: true, e: true },
    { label: tp('comparisonRows.onboarding'), f: false, o: false, e: true },
    { label: tp('comparisonRows.trust'), custom: tp('comparisonValues.reviewBased') },
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      <div className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              {tp('kicker')}
            </span>
            <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              {tp('title')}
            </h1>
            <p className="mt-4 text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
              {tp('subtitle')}
            </p>
          </div>

          {/* Pricing Tiers Grid */}
          <div className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-3">
            {tiers.map((tier, idx) => (
              <div
                key={idx}
                className={`relative flex flex-col justify-between rounded-xl border bg-card p-6 shadow-sm sm:p-8 ${
                  tier.highlight
                    ? 'border-primary ring-1 ring-primary'
                    : 'border-border'
                }`}
              >
                <div>
                  {tier.highlight && (
                    <span className="absolute -top-3 start-6 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                      Most Popular
                    </span>
                  )}
                  <h2 className="text-xl font-bold text-foreground">{tier.name}</h2>
                  <p className="mt-2 min-h-[40px] text-xs leading-relaxed text-muted-foreground">
                    {tier.tagline}
                  </p>
                  <p className="mt-4 text-2xl font-bold text-foreground">{tier.price}</p>

                  <ul className="mt-6 space-y-3 border-t border-border pt-6">
                    {tier.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2.5 text-xs text-foreground sm:text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-4">
                  <Link
                    href={`/${locale}/contact`}
                    className={`inline-flex h-10 w-full items-center justify-center rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      tier.highlight
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                        : 'border border-border bg-surface text-foreground hover:bg-muted'
                    }`}
                  >
                    {tier.cta}
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Independent Trust Policy Notice */}
          <div className="mt-12 rounded-xl border border-warning/30 bg-warning/5 p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  {tp('trustNoticeTitle')}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {tp('trustNoticeBody')}
                </p>
              </div>
            </div>
          </div>

          {/* Capability Comparison Matrix */}
          <div className="mt-16 overflow-hidden rounded-xl border border-border bg-card">
            <div className="border-b border-border bg-muted/40 p-5 sm:p-6">
              <h2 className="text-lg font-bold text-foreground">{tp('comparisonTitle')}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/20 text-muted-foreground">
                    <th className="p-4 font-semibold text-start">{tp('comparisonCols.capability')}</th>
                    <th className="p-4 text-center font-semibold">{tp('comparisonCols.foundation')}</th>
                    <th className="p-4 text-center font-semibold">{tp('comparisonCols.operations')}</th>
                    <th className="p-4 text-center font-semibold">{tp('comparisonCols.enterprise')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {comparisonRows.map((row, rIdx) => (
                    <tr key={rIdx} className="transition-colors hover:bg-muted/20">
                      <td className="p-4 font-medium text-foreground">{row.label}</td>
                      <td className="p-4 text-center">
                        {row.custom ? (
                          <span className="text-xs text-muted-foreground">{row.custom}</span>
                        ) : row.f ? (
                          <Check className="mx-auto h-4 w-4 text-success" />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        {row.custom ? (
                          <span className="text-xs text-muted-foreground">{row.custom}</span>
                        ) : row.o ? (
                          <Check className="mx-auto h-4 w-4 text-success" />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        {row.custom ? (
                          <span className="text-xs text-muted-foreground">{row.custom}</span>
                        ) : row.e ? (
                          <Check className="mx-auto h-4 w-4 text-success" />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* FAQ Accordion Section */}
          <div className="mt-16">
            <div className="mb-6 text-center">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">{tp('faqTitle')}</h2>
            </div>
            <div className="mx-auto max-w-3xl">
              <FaqAccordion />
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="mt-16 text-center">
            <Link
              href={`/${locale}/contact`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <span>{t('hero.primaryCta')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}
