'use client'

import { PreviewOnly } from '@/components/shared/preview-only'
import { useState } from 'react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import {
  Heart,
  BookmarkCheck,
  MessageSquare,
  User,
  Trash2,
  ExternalLink,
  Save,
  CheckCircle2,
  Calendar,
} from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import {
  useCustomerFavorites,
  useCustomerSavedSearches,
  useCustomerInquiries,
  useCustomerProfile,
} from '@/lib/hooks/use-customer'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { Button } from '@/components/ui/button'
import { badgeStyles } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type PortalTab = 'favorites' | 'searches' | 'inquiries' | 'profile'

const PREVIEW_SLUG_BY_UNIT_ID: Record<string, string> = {
  'unit-101': 'marina-2br-waterfront-residence-dubai',
  'unit-201': 'full-floor-sky-penthouse-dubai-marina',
}

function CustomerPortalClientScreen() {
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const t = useTranslations('customerPortal')
  const tCommon = useTranslations('common')
  const tNotif = useTranslations('notifications')
  const { formatAmount, formatArea, formatNumber, formatDate, formatDateTime } = useFormatters()

  const [activeTab, setActiveTab] = useState<PortalTab>('favorites')

  const { favorites, toggleFavorite } = useCustomerFavorites()
  const { searches, deleteSearch } = useCustomerSavedSearches()
  const { inquiries } = useCustomerInquiries()
  const { profile, updateProfile, isUpdating } = useCustomerProfile()

  const [fullName, setFullName] = useState(profile.fullName)
  const [email, setEmail] = useState(profile.email)
  const [phone, setPhone] = useState(profile.phone)
  const [savedNotice, setSavedNotice] = useState(false)

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault()
    setSavedNotice(false)
    await updateProfile({ fullName, email, phone })
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 4000)
  }

  const tabs: { key: PortalTab; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'favorites', label: t('tabs.favorites'), count: favorites.length, icon: Heart },
    { key: 'searches', label: t('tabs.searches'), count: searches.length, icon: BookmarkCheck },
    { key: 'inquiries', label: t('tabs.inquiries'), count: inquiries.length, icon: MessageSquare },
    { key: 'profile', label: t('tabs.profile'), count: 0, icon: User },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
      />

      {/* Portal Tabs */}
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-border">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'border-primary text-foreground font-semibold'
                  : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
              )}
            >
              <Icon className={cn('h-4 w-4', active && 'text-primary')} aria-hidden="true" />
              {tab.label}
              {tab.count > 0 && (
                <span className="rounded-full bg-primary/15 px-1.5 py-0.2 text-[10px] text-primary font-semibold tabular-nums">
                  {formatNumber(tab.count)}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Tab Panel 1: Favorites */}
      {activeTab === 'favorites' && (
        <div className="space-y-4">
          {favorites.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-16 text-center space-y-3">
              <Heart className="mx-auto h-8 w-8 text-muted-foreground/60" />
              <h3 className="text-sm font-semibold text-foreground">{t('favorites.empty')}</h3>
              <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                {t('favorites.emptyDesc')}
              </p>
              <Button asChild size="sm" className="mt-2 text-xs">
                <Link href={`/${locale}/marketplace`} prefetch={false}>{t('favorites.explore')}</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {favorites.map((fav) => (
                <div
                  key={fav.id}
                  className="overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={fav.coverImageUrl}
                      alt={fav.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 end-3">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(fav)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-card/90 text-destructive shadow backdrop-blur-md hover:bg-destructive hover:text-destructive-foreground transition-colors"
                        title={t('favorites.remove')}
                      >
                        <Heart className="h-4 w-4 fill-current" />
                      </button>
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <div>
                      <span className="text-[11px] font-medium text-primary">
                        {fav.projectName}
                      </span>
                      <h4 className="text-xs font-bold text-foreground line-clamp-1 mt-0.5">
                        {fav.title}
                      </h4>
                    </div>
                    <div className="flex items-center justify-between border-t border-border pt-3">
                      <div>
                        <span className="text-[10px] text-muted-foreground">Price</span>
                        <p className="text-sm font-bold text-foreground tabular-nums">
                          {formatAmount(fav.price)} {fav.currency}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1">
                        <Link
                          href={
                            (fav.slug ?? (fav.unitId ? PREVIEW_SLUG_BY_UNIT_ID[fav.unitId] : undefined))
                              ? `/${locale}/marketplace/properties/${fav.slug ?? PREVIEW_SLUG_BY_UNIT_ID[fav.unitId!]}`
                              : `/${locale}/marketplace/search`
                          }
                          prefetch={false}
                        >
                          View <ExternalLink className="h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Panel 2: Saved Searches */}
      {activeTab === 'searches' && (
        <div className="space-y-4">
          {searches.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-16 text-center space-y-3">
              <BookmarkCheck className="mx-auto h-8 w-8 text-muted-foreground/60" />
              <h3 className="text-sm font-semibold text-foreground">{t('searches.empty')}</h3>
              <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                {t('searches.emptyDesc')}
              </p>
            </div>
          ) : (
            <DataTableCard>
              <DataTableHead>
                <tr>
                  <DataTableHeaderCell>Search Name & Criteria</DataTableHeaderCell>
                  <DataTableHeaderCell>Created Date</DataTableHeaderCell>
                  <DataTableHeaderCell align="end">Actions</DataTableHeaderCell>
                </tr>
              </DataTableHead>
              <DataTableBody>
                {searches.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3 space-y-0.5">
                      <p className="text-xs font-semibold text-foreground">{s.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {[
                          s.city && `City: ${s.city}`,
                          s.propertyType && `Type: ${s.propertyType}`,
                          s.bedrooms && `${s.bedrooms}+ Beds`,
                          s.priceMax && `Max: ${formatAmount(s.priceMax)} AED`,
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                      {formatDate(s.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteSearch(s.id)}
                        className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                        title={t('searches.delete')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </DataTableBody>
            </DataTableCard>
          )}
        </div>
      )}

      {/* Tab Panel 3: Inquiries */}
      {activeTab === 'inquiries' && (
        <div className="space-y-4">
          {inquiries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-16 text-center space-y-3">
              <MessageSquare className="mx-auto h-8 w-8 text-muted-foreground/60" />
              <h3 className="text-sm font-semibold text-foreground">{t('inquiries.empty')}</h3>
              <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                {t('inquiries.emptyDesc')}
              </p>
            </div>
          ) : (
            <DataTableCard>
              <DataTableHead>
                <tr>
                  <DataTableHeaderCell>{t('inquiries.project')} / {t('inquiries.unit')}</DataTableHeaderCell>
                  <DataTableHeaderCell>{t('inquiries.status')}</DataTableHeaderCell>
                  <DataTableHeaderCell>Assigned Agent & Schedule</DataTableHeaderCell>
                  <DataTableHeaderCell>{t('inquiries.date')}</DataTableHeaderCell>
                </tr>
              </DataTableHead>
              <DataTableBody>
                {inquiries.map((inq) => (
                  <tr key={inq.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3 space-y-0.5">
                      <p className="text-xs font-semibold text-foreground">{inq.projectName}</p>
                      <p className="text-[11px] text-muted-foreground">
                        Unit {inq.unitNumber}
                      </p>
                      <p className="text-[11px] text-foreground/80 italic mt-1">
                        &ldquo;{inq.message}&rdquo;
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          badgeStyles({ tone: 'neutral' }),
                          inq.status === 'SCHEDULED' && 'border-success/35 bg-success/15 text-success font-semibold',
                          inq.status === 'CONTACTED' && 'border-info/35 bg-info/15 text-info',
                          inq.status === 'PENDING' && 'border-warning/35 bg-warning/15 text-warning',
                        )}
                      >
                        {t(`inquiries.statuses.${inq.status}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs space-y-0.5">
                      {inq.agentName ? (
                        <p className="font-medium text-foreground">{inq.agentName}</p>
                      ) : (
                        <p className="text-muted-foreground">Unassigned</p>
                      )}
                      {inq.viewingDate && (
                        <p className="inline-flex items-center gap-1 text-[11px] text-success font-medium">
                          <Calendar className="h-3 w-3" />
                          Viewing: {formatDateTime(inq.viewingDate)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                      {formatDate(inq.submittedAt)}
                    </td>
                  </tr>
                ))}
              </DataTableBody>
            </DataTableCard>
          )}
        </div>
      )}

      {/* Tab Panel 4: Profile Settings */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleUpdateProfile}
          className="max-w-xl space-y-5 rounded-xl border border-border bg-card p-6 shadow-sm"
        >
          <div>
            <h3 className="text-sm font-semibold text-foreground">{t('profile.title')}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Update your buyer contact details used when submitting marketplace inquiries.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {t('profile.name')}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {t('profile.email')}
              </label>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {t('profile.phone')}
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button type="submit" size="sm" loading={isUpdating}>
              <Save className="h-4 w-4 me-1.5" />
              {t('profile.update')}
            </Button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs text-success font-medium">
                <CheckCircle2 className="h-4 w-4" />
                {t('profile.success')}
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  )
}

export function CustomerPortalClient() {
  return (
    <PreviewOnly>
      <CustomerPortalClientScreen />
    </PreviewOnly>
  )
}
