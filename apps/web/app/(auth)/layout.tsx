import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { BrandMark } from '@/components/shared/brand-mark'
import { LanguageSwitcher } from '@/components/shared/language-switcher'

export const metadata: Metadata = {
  robots: {
    index:  false,
    follow: false,
  },
}

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('auth')
  const tShell = await getTranslations('shell')

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-indigo px-12 py-12 text-brand-ivory lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, hsl(31 42% 86%) 1px, transparent 1px), linear-gradient(to bottom, hsl(31 42% 86%) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div className="relative z-10">
          <BrandMark tone="on-dark" showSubtitle />
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-brand-champagne/80">
            {t('brandTagline')}
          </p>
          <h2 className="text-balance text-[28px] font-semibold leading-[1.25] tracking-tight text-brand-ivory">
            {t('brandStatement')}
          </h2>
        </div>

        <p className="relative z-10 text-xs text-brand-lavender-grey/80">
          {tShell('brandName')} · MALAKY Studio
        </p>
      </aside>

      <div className="relative flex min-h-screen flex-col px-4 py-6 sm:px-8 sm:py-8">
        <header className="flex items-center justify-between gap-4">
          <div className="lg:invisible">
            <BrandMark tone="auto" showSubtitle />
          </div>
          <LanguageSwitcher />
        </header>

        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-8 sm:py-12">
          {children}
        </main>
      </div>
    </div>
  )
}
