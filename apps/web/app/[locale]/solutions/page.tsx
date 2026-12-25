import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import {
  Building,
  Users2,
  Globe2,
  CheckCircle2,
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
    path: 'solutions',
    title: t('meta.solutionsTitle'),
    description: t('meta.solutionsDescription'),
    brandName: t('brandWordmark'),
  })
}

export default async function SolutionsPage({ params }: PageProps) {
  if (!isSupportedLocale(params.locale)) {
    notFound()
  }

  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketingSite' })
  const ts = (k: string) => t(`solutionsPage.${k}`)

  const tracks = [
    {
      icon: Building,
      title: ts('developers.title'),
      summary: ts('developers.summary'),
      points: [
        ts('developers.points.one'),
        ts('developers.points.two'),
        ts('developers.points.three'),
      ],
      alt: ts('developers.imageAlt'),
    },
    {
      icon: Users2,
      title: ts('brokerages.title'),
      summary: ts('brokerages.summary'),
      points: [
        ts('brokerages.points.one'),
        ts('brokerages.points.two'),
        ts('brokerages.points.three'),
      ],
      alt: ts('brokerages.imageAlt'),
    },
    {
      icon: Globe2,
      title: ts('portfolios.title'),
      summary: ts('portfolios.summary'),
      points: [
        ts('portfolios.points.one'),
        ts('portfolios.points.two'),
        ts('portfolios.points.three'),
      ],
      alt: ts('portfolios.imageAlt'),
    },
  ]

  return (
    <div className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            {ts('kicker')}
          </span>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            {ts('title')}
          </h1>
          <p className="mt-4 text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
            {ts('subtitle')}
          </p>
        </div>

        {/* Solutions Tracks */}
        <div className="mt-16 space-y-12">
          {tracks.map((track, idx) => {
            const Icon = track.icon
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8 lg:p-10"
              >
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  <div className="max-w-2xl space-y-4">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="text-xl font-bold text-foreground sm:text-2xl">{track.title}</h2>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {track.summary}
                    </p>

                    <ul className="mt-6 space-y-3 pt-2">
                      {track.points.map((pt, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2.5 text-xs text-foreground sm:text-sm">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 flex shrink-0 lg:mt-0">
                    <Link
                      href={`/${locale}/contact`}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-surface px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <span>Explore this track</span>
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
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
  )
}
