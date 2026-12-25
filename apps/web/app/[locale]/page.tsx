import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import {
  ShieldCheck,
  Building2,
  GitBranch,
  Receipt,
  Share2,
  ArrowRight,
  CheckCircle2,
  LayoutDashboard,
  Layers,
  Sparkles,
} from 'lucide-react'
import { isSupportedLocale, type Locale } from '@/i18n/config'
import {
  buildPublicMetadata,
  buildOrganizationJsonLd,
  buildSoftwareJsonLd,
  serializeJsonLd,
} from '@/lib/seo'

interface PageProps {
  params: { locale: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isSupportedLocale(params.locale)) return {}
  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketingSite' })

  return buildPublicMetadata({
    locale,
    path: '',
    title: t('meta.homeTitle'),
    description: t('meta.homeDescription'),
    brandName: t('brandWordmark'),
  })
}

export default async function MarketingHomePage({ params }: PageProps) {
  if (!isSupportedLocale(params.locale)) {
    notFound()
  }

  const locale = params.locale as Locale
  const t = await getTranslations({ locale, namespace: 'marketingSite' })

  const orgJsonLd = buildOrganizationJsonLd(locale, t('brandWordmark'), t('meta.homeDescription'))
  const appJsonLd = buildSoftwareJsonLd(locale, t('brandWordmark'), t('meta.homeDescription'))

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(orgJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(appJsonLd) }}
      />

      {/* ─── Hero Section ──────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-border bg-background py-16 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {t('hero.kicker')}
            </span>

            <h1 className="mt-5 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {t('hero.title')}
            </h1>

            <p className="mt-6 text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t('hero.subtitle')}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/${locale}/contact`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <span>{t('hero.primaryCta')}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
              <Link
                href={`/${locale}/features`}
                className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-surface px-6 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {t('hero.secondaryCta')}
              </Link>
            </div>

            {/* Proof Badges */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-muted-foreground sm:gap-6">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                {t('hero.bullet1')}
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                {t('hero.bullet2')}
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                {t('hero.bullet3')}
              </span>
            </div>
          </div>

          {/* Architectural Preview Frame */}
          <div className="mt-12 rounded-xl border border-border bg-card p-4 shadow-xl sm:p-6 lg:mt-16">
            <div className="flex items-center justify-between border-b border-border pb-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="font-semibold text-foreground">ABLAJ Real Estate OS</span>
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">Bilingual LTR / RTL</span>
              </div>
              <span className="hidden font-mono text-[11px] sm:inline">apps/web · Enterprise Suite</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Active Deals Pipeline</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">12 Stages</p>
                <p className="mt-1 text-xs text-success">Role-aware agent view</p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Building Inventory</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">Unit Heatmaps</p>
                <p className="mt-1 text-xs text-info">Availability matrix</p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Installment Finance</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">Milestones</p>
                <p className="mt-1 text-xs text-warning">Currency neutral</p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Marketplace Publishing</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">Opt-In</p>
                <p className="mt-1 text-xs text-primary">Hybrid moderation</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Pillars Section ───────────────────────────────────────────────────── */}
      <section className="border-b border-border bg-surface py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              {t('pillars.kicker')}
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('pillars.title')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t('pillars.subtitle')}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <GitBranch className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-foreground">{t('pillars.crm.title')}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t('pillars.crm.summary')}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-info/10 text-info">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-foreground">{t('pillars.inventory.title')}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t('pillars.inventory.summary')}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10 text-warning">
                <Receipt className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-foreground">{t('pillars.finance.title')}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t('pillars.finance.summary')}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-success/10 text-success">
                <Share2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-foreground">{t('pillars.publishing.title')}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t('pillars.publishing.summary')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Lifecycle Section ─────────────────────────────────────────────────── */}
      <section className="border-b border-border bg-background py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              {t('lifecycle.kicker')}
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('lifecycle.title')}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t('lifecycle.subtitle')}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative rounded-xl border border-border bg-card p-6">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Step 01</span>
              <h3 className="mt-2 text-base font-semibold text-foreground">{t('lifecycle.capture.title')}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t('lifecycle.capture.summary')}
              </p>
            </div>

            <div className="relative rounded-xl border border-border bg-card p-6">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Step 02</span>
              <h3 className="mt-2 text-base font-semibold text-foreground">{t('lifecycle.inventory.title')}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t('lifecycle.inventory.summary')}
              </p>
            </div>

            <div className="relative rounded-xl border border-border bg-card p-6">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Step 03</span>
              <h3 className="mt-2 text-base font-semibold text-foreground">{t('lifecycle.close.title')}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t('lifecycle.close.summary')}
              </p>
            </div>

            <div className="relative rounded-xl border border-border bg-card p-6">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Step 04</span>
              <h3 className="mt-2 text-base font-semibold text-foreground">{t('lifecycle.publish.title')}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t('lifecycle.publish.summary')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Marketplace Policy Trust Callout ─────────────────────────────────── */}
      <section className="border-b border-border bg-surface py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-primary/25 bg-primary/5 p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="hidden rounded-lg bg-primary/10 p-2.5 text-primary sm:flex">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="flex-1 space-y-2">
                <h3 className="text-base font-semibold text-foreground">
                  {t('marketplacePolicy.title')}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t('marketplacePolicy.body')}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>{t('marketplacePolicy.bullet1')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>{t('marketplacePolicy.bullet2')}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA Band ─────────────────────────────────────────────────────────── */}
      <section className="bg-background py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t('ctaBand.title')}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t('ctaBand.subtitle')}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/${locale}/contact`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{t('ctaBand.cta')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-surface px-6 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t('ctaBand.altCta')}
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
