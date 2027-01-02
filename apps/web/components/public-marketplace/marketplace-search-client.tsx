'use client'

import { PreviewOnly } from '@/components/shared/preview-only'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import * as RadixDialog from '@radix-ui/react-dialog'
import {
  Search,
  SlidersHorizontal,
  X,
  LayoutGrid,
  List,
  BookmarkPlus,
  Building2,
} from 'lucide-react'
import { PropertyCard } from '@/components/public-marketplace/property-card'
import { SaveSearchDialog } from '@/components/modules/customer/save-search-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { marketplaceFrom } from '@/lib/marketplace-data'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { getLocaleDirection, type Locale } from '@/i18n/config'
import { cn } from '@/lib/utils'
import type {
  PublicListing,
  PublicOrganizationProfile,
  MarketplaceSort,
  PublicPropertyType,
  PublicTransactionType,
} from '@/lib/types-public-marketplace'

const PROPERTY_TYPES: PublicPropertyType[] = [
  'APARTMENT',
  'VILLA',
  'TOWNHOUSE',
  'DUPLEX',
  'PENTHOUSE',
  'OFFICE',
]

const CURRENCIES = ['AED', 'EGP', 'SAR', 'USD'] as const

interface MarketplaceSearchClientProps {
  locale: Locale
  listings: PublicListing[]
  organizations: PublicOrganizationProfile[]
}

export function MarketplaceSearchClient({ locale, listings, organizations }: MarketplaceSearchClientProps) {
  const { filterPublicListings, getAvailableCities, getOrganizationBySlug } = marketplaceFrom(listings, organizations)
  const t = useTranslations('marketplace')
  const { formatNumber } = useFormatters()
  const router = useRouter()
  const searchParams = useSearchParams()
  const dir = getLocaleDirection(locale)

  const [q, setQ] = useState(searchParams.get('q') ?? '')
  const [city, setCity] = useState(searchParams.get('city') ?? 'ALL')
  const [type, setType] = useState<PublicPropertyType | 'ALL'>(
    (searchParams.get('type') as PublicPropertyType) || 'ALL',
  )
  const [transaction, setTransaction] = useState<PublicTransactionType | 'ALL'>(
    (searchParams.get('transaction') as PublicTransactionType) || 'ALL',
  )
  const [bedrooms, setBedrooms] = useState(searchParams.get('bedrooms') ?? '')
  const [currency, setCurrency] = useState(searchParams.get('currency') ?? 'ALL')
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '')
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '')
  const [sort, setSort] = useState<MarketplaceSort>(
    (searchParams.get('sort') as MarketplaceSort) || 'featured',
  )
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get('page')) || 1))
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)

  const cities = getAvailableCities()

  // Sync URL query parameters so searches remain shareable
  useEffect(() => {
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (city !== 'ALL') params.set('city', city)
    if (type !== 'ALL') params.set('type', type)
    if (transaction !== 'ALL') params.set('transaction', transaction)
    if (bedrooms) params.set('bedrooms', bedrooms)
    if (currency !== 'ALL') params.set('currency', currency)
    if (minPrice) params.set('minPrice', minPrice)
    if (maxPrice) params.set('maxPrice', maxPrice)
    if (sort !== 'featured') params.set('sort', sort)
    if (page > 1) params.set('page', String(page))
    const qs = params.toString()
    router.replace(qs ? `/${locale}/marketplace/search?${qs}` : `/${locale}/marketplace/search`, {
      scroll: false,
    })
  }, [q, city, type, transaction, bedrooms, currency, minPrice, maxPrice, sort, page, locale, router])

  const result = filterPublicListings({
    q,
    city,
    type,
    transaction,
    bedrooms: bedrooms ? Number(bedrooms) : null,
    currency,
    minPrice: minPrice ? Number(minPrice) : null,
    maxPrice: maxPrice ? Number(maxPrice) : null,
    sort,
    page,
    pageSize: 6,
  })

  function clearAll() {
    setQ('')
    setCity('ALL')
    setType('ALL')
    setTransaction('ALL')
    setBedrooms('')
    setCurrency('ALL')
    setMinPrice('')
    setMaxPrice('')
    setSort('featured')
    setPage(1)
  }

  const activeChips: Array<{ key: string; label: string; clear: () => void }> = []
  if (q.trim()) activeChips.push({ key: 'q', label: `"${q.trim()}"`, clear: () => { setQ(''); setPage(1) } })
  if (transaction !== 'ALL') activeChips.push({ key: 'tx', label: transaction === 'BUY' ? t('filters.buy') : t('filters.rent'), clear: () => { setTransaction('ALL'); setPage(1) } })
  if (type !== 'ALL') activeChips.push({ key: 'type', label: t(`types.${type}`), clear: () => { setType('ALL'); setPage(1) } })
  if (city !== 'ALL') {
    const cityObj = cities.find((c) => c.value === city)
    activeChips.push({
      key: 'city',
      label: locale === 'ar' && cityObj ? cityObj.labelAr : city,
      clear: () => { setCity('ALL'); setPage(1) },
    })
  }
  if (bedrooms) activeChips.push({ key: 'beds', label: t('specs.bedrooms', { count: `${formatNumber(Number(bedrooms))}+` }), clear: () => { setBedrooms(''); setPage(1) } })
  if (currency !== 'ALL') activeChips.push({ key: 'cur', label: currency, clear: () => { setCurrency('ALL'); setPage(1) } })
  if (minPrice) activeChips.push({ key: 'min', label: `${t('filters.minPrice')}: ${formatNumber(Number(minPrice))}`, clear: () => { setMinPrice(''); setPage(1) } })
  if (maxPrice) activeChips.push({ key: 'max', label: `${t('filters.maxPrice')}: ${formatNumber(Number(maxPrice))}`, clear: () => { setMaxPrice(''); setPage(1) } })

  const filterControls = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">{t('filters.transaction')}</Label>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
          {(['ALL', 'BUY', 'RENT'] as const).map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => { setTransaction(val); setPage(1) }}
              className={cn(
                'rounded-md py-1.5 text-xs font-medium transition',
                transaction === val ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {val === 'ALL' ? t('filters.allTransactions') : val === 'BUY' ? t('filters.buy') : t('filters.rent')}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mkt-filter-type" className="text-xs font-semibold">{t('filters.propertyType')}</Label>
        <select
          id="mkt-filter-type"
          value={type}
          onChange={(e) => { setType(e.target.value as PublicPropertyType | 'ALL'); setPage(1) }}
          className="h-9 w-full rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('filters.allTypes')}</option>
          {PROPERTY_TYPES.map((pt) => (
            <option key={pt} value={pt}>{t(`types.${pt}`)}</option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mkt-filter-city" className="text-xs font-semibold">{t('filters.city')}</Label>
        <select
          id="mkt-filter-city"
          value={city}
          onChange={(e) => { setCity(e.target.value); setPage(1) }}
          className="h-9 w-full rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('filters.allCities')}</option>
          {cities.map((c) => (
            <option key={c.value} value={c.value}>
              {locale === 'ar' ? c.labelAr : c.value} ({formatNumber(c.count)})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mkt-filter-beds" className="text-xs font-semibold">{t('filters.bedrooms')}</Label>
        <select
          id="mkt-filter-beds"
          value={bedrooms}
          onChange={(e) => { setBedrooms(e.target.value); setPage(1) }}
          className="h-9 w-full rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">{t('filters.anyBedrooms')}</option>
          {[1, 2, 3, 4].map((b) => (
            <option key={b} value={String(b)}>{formatNumber(b)}+</option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mkt-filter-currency" className="text-xs font-semibold">{t('filters.currency')}</Label>
        <select
          id="mkt-filter-currency"
          value={currency}
          onChange={(e) => { setCurrency(e.target.value); setPage(1) }}
          className="h-9 w-full rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">{t('filters.allCurrencies')}</option>
          {CURRENCIES.map((cur) => (
            <option key={cur} value={cur}>{cur}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="mkt-min-price" className="text-xs">{t('filters.minPrice')}</Label>
          <Input
            id="mkt-min-price"
            type="number"
            min={0}
            dir="ltr"
            value={minPrice}
            onChange={(e) => { setMinPrice(e.target.value); setPage(1) }}
            placeholder="0"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="mkt-max-price" className="text-xs">{t('filters.maxPrice')}</Label>
          <Input
            id="mkt-max-price"
            type="number"
            min={0}
            dir="ltr"
            value={maxPrice}
            onChange={(e) => { setMaxPrice(e.target.value); setPage(1) }}
            placeholder="∞"
          />
        </div>
      </div>

      {activeChips.length > 0 && (
        <Button type="button" variant="outline" size="sm" className="w-full" onClick={clearAll}>
          {t('filters.clearAll')}
        </Button>
      )}
    </div>
  )

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Search Header Bar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1) }}
            placeholder={t('hero.searchPlaceholder')}
            className="ps-9 h-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setDrawerOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>{t('filters.openFilters')}</span>
          </Button>

          <Button type="button" variant="outline" size="sm" onClick={() => setSaveOpen(true)}>
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            <span>{t('filters.saveSearch')}</span>
          </Button>

          <select
            aria-label={t('filters.sortLabel')}
            value={sort}
            onChange={(e) => { setSort(e.target.value as MarketplaceSort); setPage(1) }}
            className="h-9 rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="featured">{t('filters.sortFeatured')}</option>
            <option value="newest">{t('filters.sortNewest')}</option>
            <option value="price_asc">{t('filters.sortPriceAsc')}</option>
            <option value="price_desc">{t('filters.sortPriceDesc')}</option>
            <option value="area_desc">{t('filters.sortAreaDesc')}</option>
          </select>

          <div className="hidden sm:inline-flex items-center rounded-md border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label={t('filters.gridView')}
              aria-pressed={layout === 'grid'}
              className={cn(
                'inline-flex h-7 w-7 items-center justify-center rounded-sm transition',
                layout === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label={t('filters.listView')}
              aria-pressed={layout === 'list'}
              className={cn(
                'inline-flex h-7 w-7 items-center justify-center rounded-sm transition',
                layout === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Results Count + Active Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-foreground">
          {t('filters.resultsCount', { count: result.total })}
        </p>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-destructive/40 hover:text-destructive"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="ms-1 text-xs font-medium text-primary hover:underline"
            >
              {t('filters.clearAll')}
            </button>
          </div>
        )}
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">{t('filters.title')}</h2>
            {filterControls}
          </div>
        </aside>

        {/* Results */}
        <div className="space-y-6">
          {result.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center space-y-3">
              <Building2 className="h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
              <h2 className="text-base font-semibold text-foreground">{t('filters.emptyTitle')}</h2>
              <p className="max-w-sm text-xs text-muted-foreground">{t('filters.emptySubtitle')}</p>
              <Button type="button" size="sm" variant="outline" onClick={clearAll}>
                {t('filters.clearAll')}
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                layout === 'grid'
                  ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3'
                  : 'flex flex-col gap-4',
              )}
            >
              {result.items.map((item) => {
                const org = getOrganizationBySlug(item.organizationSlug)
                return (
                  <PropertyCard
                    key={item.id}
                    listing={item}
                    locale={locale}
                    layout={layout}
                    organizationName={org ? (locale === 'ar' ? org.nameAr : org.nameEn) : undefined}
                    organizationTrusted={org?.isTrusted}
                  />
                )
              })}
            </div>
          )}

          {/* Pagination */}
          {result.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={result.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t('filters.previous')}
              </Button>
              <span className="text-xs text-muted-foreground tabular-nums">
                {t('filters.pageOf', {
                  page: formatNumber(result.page),
                  total: formatNumber(result.totalPages),
                })}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={result.page >= result.totalPages}
                onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
              >
                {t('filters.next')}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      <RadixDialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <RadixDialog.Portal>
          <RadixDialog.Overlay className="fixed inset-0 z-50 bg-brand-indigo/60 backdrop-blur-[2px] lg:hidden" />
          <RadixDialog.Content
            dir={dir}
            aria-describedby={undefined}
            className="fixed inset-y-0 end-0 z-50 flex w-[310px] max-w-[90vw] flex-col border-s border-border bg-surface p-5 shadow-xl overflow-y-auto focus:outline-none lg:hidden"
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <RadixDialog.Title className="text-sm font-semibold text-foreground">
                {t('filters.title')}
              </RadixDialog.Title>
              <RadixDialog.Close asChild>
                <button
                  type="button"
                  aria-label={t('filters.closeFilters')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </RadixDialog.Close>
            </div>
            <div className="flex-1">{filterControls}</div>
            <Button type="button" className="mt-5 w-full" onClick={() => setDrawerOpen(false)}>
              {t('filters.apply')}
            </Button>
          </RadixDialog.Content>
        </RadixDialog.Portal>
      </RadixDialog.Root>

      {/* Save Search Dialog */}
      <PreviewOnly notice={false}><SaveSearchDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        currentCriteria={{
          propertyType: type !== 'ALL' ? type : undefined,
          city: city !== 'ALL' ? city : undefined,
          priceMax: maxPrice ? Number(maxPrice) : undefined,
          bedrooms: bedrooms ? Number(bedrooms) : undefined,
        }}
      /></PreviewOnly>
    </div>
  )
}
