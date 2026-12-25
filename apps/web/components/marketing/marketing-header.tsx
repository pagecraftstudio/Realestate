'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import * as RadixDialog from '@radix-ui/react-dialog'
import { Menu, X } from 'lucide-react'
import { getLocaleDirection, type Locale } from '@/i18n/config'
import { cn } from '@/lib/utils'
import { PublicLocaleSwitcher } from './public-locale-switcher'

interface MarketingHeaderProps {
  locale: Locale
}

/**
 * Strict 3-zone marketing top bar:
 * [Single-element Brand wordmark] — [5 concise single-line links] — [1 primary CTA]
 */
export function MarketingHeader({ locale }: MarketingHeaderProps) {
  const pathname = usePathname()
  const t = useTranslations('marketingSite')
  const [mobileOpen, setMobileOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const dir = getLocaleDirection(locale)

  const navLinks = [
    { href: `/${locale}/marketplace`, label: t('nav.marketplace') },
    { href: `/${locale}/features`, label: t('nav.features') },
    { href: `/${locale}/solutions`, label: t('nav.solutions') },
    { href: `/${locale}/pricing`, label: t('nav.pricing') },
    { href: `/${locale}/account`, label: t('nav.myAccount') },
    { href: '/login', label: t('nav.signIn') },
  ]

  function isActive(href: string) {
    if (href === '/login') return false
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          href={`/${locale}`}
          className={cn(
            'shrink-0 whitespace-nowrap font-bold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm',
            locale === 'ar' ? 'text-xl tracking-normal' : 'text-lg tracking-[0.08em]',
          )}
        >
          {t('brandWordmark')}
        </Link>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label={t('nav.mainNavLabel')}
          className="hidden items-center gap-6 md:flex"
        >
          {navLinks.map((link) => {
            const active = isActive(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'shrink-0 whitespace-nowrap text-sm font-medium underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm',
                  active ? 'text-foreground underline' : 'text-muted-foreground',
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        {/* Zone 3: 1 primary CTA (desktop) + mobile menu trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/${locale}/contact`}
            className="hidden shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:inline-flex"
          >
            {t('nav.requestDemo')}
          </Link>

          <button
            ref={triggerRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            aria-controls="marketing-mobile-nav"
            aria-label={t('nav.openMenu')}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Accessible RTL-aware Mobile Drawer */}
      <RadixDialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <RadixDialog.Portal>
          <RadixDialog.Overlay className="fixed inset-0 z-50 bg-brand-indigo/60 backdrop-blur-[2px] md:hidden" />
          <RadixDialog.Content
            id="marketing-mobile-nav"
            dir={dir}
            aria-describedby={undefined}
            onOpenAutoFocus={(e) => {
              e.preventDefault()
              closeRef.current?.focus()
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault()
              triggerRef.current?.focus()
            }}
            className="fixed inset-y-0 end-0 z-50 flex w-[290px] max-w-[85vw] flex-col border-s border-border bg-surface p-5 text-foreground shadow-xl focus:outline-none md:hidden"
          >
            <RadixDialog.Title className="sr-only">
              {t('nav.mainNavLabel')}
            </RadixDialog.Title>

            <div className="flex items-center justify-between border-b border-border pb-4">
              <Link
                href={`/${locale}`}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'font-bold text-foreground',
                  locale === 'ar' ? 'text-xl tracking-normal' : 'text-lg tracking-[0.08em]',
                )}
              >
                {t('brandWordmark')}
              </Link>
              <RadixDialog.Close
                ref={closeRef}
                type="button"
                aria-label={t('nav.closeMenu')}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </RadixDialog.Close>
            </div>

            <nav aria-label={t('nav.mainNavLabel')} className="mt-6 flex flex-1 flex-col gap-1">
              {navLinks.map((link) => {
                const active = isActive(link.href)
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch={false}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-[44px] items-center rounded-md px-3 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                  >
                    {link.label}
                  </Link>
                )
              })}
            </nav>

            <div className="space-y-3 border-t border-border pt-4">
              <PublicLocaleSwitcher locale={locale} className="h-11 w-full justify-center text-sm" />
              <Link
                href={`/${locale}/contact`}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {t('nav.requestDemo')}
              </Link>
            </div>
          </RadixDialog.Content>
        </RadixDialog.Portal>
      </RadixDialog.Root>
    </header>
  )
}
