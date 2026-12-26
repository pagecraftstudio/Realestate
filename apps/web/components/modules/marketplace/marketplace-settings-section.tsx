'use client'

import { PreviewOnly } from '@/components/shared/preview-only'
import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import {
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  Save,
  CheckCircle2,
  Store,
  PauseCircle,
  PlayCircle,
  XCircle,
  ArrowRightLeft,
} from 'lucide-react'
import { useMarketplaceParticipation } from '@/lib/hooks/use-marketplace-publishing'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { badgeStyles } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

function MarketplaceSettingsSectionScreen({ canManage }: { canManage: boolean }) {
  const t = useTranslations('publishing')
  const tCommon = useTranslations('common')
  const tNotif = useTranslations('notifications')

  const {
    profile,
    isLoading,
    updateProfile,
    isUpdating,
    setParticipationStatus,
    setTrustStatus,
  } = useMarketplaceParticipation()

  const [displayName, setDisplayName] = useState('')
  const [bioEn, setBioEn] = useState('')
  const [bioAr, setBioAr] = useState('')
  const [publicEmail, setPublicEmail] = useState('')
  const [publicPhone, setPublicPhone] = useState('')
  const [cities, setCities] = useState('')
  const [savedNotice, setSavedNotice] = useState(false)
  const [confirmDialog, setConfirmDialog] = useState<
    'pause' | 'withdraw' | null
  >(null)

  useEffect(() => {
    if (!profile) return
    setDisplayName(profile.displayName ?? '')
    setBioEn(profile.bio ?? '')
    setBioAr(profile.bioAr ?? '')
    setPublicEmail(profile.publicEmail ?? '')
    setPublicPhone(profile.publicPhone ?? '')
    setCities(profile.operatingCities ? profile.operatingCities.join(', ') : '')
  }, [profile])

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    setSavedNotice(false)
    await updateProfile({
      displayName,
      bio: bioEn,
      bioAr,
      publicEmail,
      publicPhone,
      operatingCities: cities
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
    })
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 4000)
  }

  const isEnrolled = profile.participationStatus === 'ACTIVE'
  const isPaused = profile.participationStatus === 'PAUSED'
  const isWithdrawn =
    profile.participationStatus === 'WITHDRAWN' ||
    profile.participationStatus === 'NOT_ENROLLED'

  return (
    <div className="space-y-6">
      {/* ─── Card 1: Opt-In Participation Lifecycle ────────────────── */}
      <div className="space-y-5 rounded-lg border border-border bg-card p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-foreground">
                {t('optInTitle')}
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {t('optInDescription')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                badgeStyles({ tone: 'neutral' }),
                profile.participationStatus === 'ACTIVE' &&
                  'border-success/30 bg-success/10 text-success font-semibold',
                profile.participationStatus === 'PAUSED' &&
                  'border-warning/35 bg-warning/15 text-warning font-semibold',
                (profile.participationStatus === 'WITHDRAWN' ||
                  profile.participationStatus === 'NOT_ENROLLED') &&
                  'border-border bg-muted text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'inline-block h-1.5 w-1.5 rounded-full',
                  profile.participationStatus === 'ACTIVE' && 'bg-success',
                  profile.participationStatus === 'PAUSED' && 'bg-warning',
                  isWithdrawn && 'bg-muted-foreground',
                )}
                aria-hidden="true"
              />
              {t(`participation.${profile.participationStatus}`)}
            </span>
          </div>
        </div>

        {/* Mandatory Policy Warning Banner */}
        <div className="flex items-start gap-3 rounded-md border border-primary/25 bg-primary/5 p-4">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
          <div className="space-y-1 text-xs">
            <p className="font-medium text-foreground">
              {t('optInPolicyNote')}
            </p>
            <p className="text-muted-foreground">
              {t(`participationDescriptions.${profile.participationStatus}`)}
            </p>
          </div>
        </div>

        {/* Lifecycle Action Buttons */}
        {canManage && (
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            {isWithdrawn && (
              <Button
                type="button"
                onClick={() => setParticipationStatus('ACTIVE')}
                disabled={isUpdating}
                className="gap-2"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                {t('activate')}
              </Button>
            )}

            {isEnrolled && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDialog('pause')}
                  disabled={isUpdating}
                  className="gap-2"
                >
                  <PauseCircle className="h-4 w-4" aria-hidden="true" />
                  {t('pause')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDialog('withdraw')}
                  disabled={isUpdating}
                  className="gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  {t('withdraw')}
                </Button>
              </>
            )}

            {isPaused && (
              <>
                <Button
                  type="button"
                  onClick={() => setParticipationStatus('ACTIVE')}
                  disabled={isUpdating}
                  className="gap-2"
                >
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  {t('resume')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDialog('withdraw')}
                  disabled={isUpdating}
                  className="gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  {t('withdraw')}
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {/* ─── Card 2: Administrative Trust Verification ─────────────── */}
      <div className="space-y-4 rounded-lg border border-border bg-card p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            {profile.trustStatus === 'TRUSTED' ? (
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-info" aria-hidden="true" />
            )}
            <h2 className="text-sm font-semibold text-foreground">
              {t('trustTitle')}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                badgeStyles({ tone: 'neutral' }),
                profile.trustStatus === 'TRUSTED'
                  ? 'border-success/35 bg-success/15 text-success font-semibold'
                  : 'border-info/35 bg-info/15 text-info',
              )}
            >
              {profile.trustStatus === 'TRUSTED'
                ? t('trustTrusted')
                : t('trustStandard')}
            </span>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {profile.trustStatus === 'TRUSTED'
            ? t('trustTrustedDesc')
            : t('trustStandardDesc')}
        </p>

        <div className="rounded-md border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
          {t('trustAdminNotice')}
        </div>

        {canManage && (
          <div className="border-t border-border pt-3">
            <button
              type="button"
              onClick={() =>
                setTrustStatus(
                  profile.trustStatus === 'TRUSTED' ? 'STANDARD' : 'TRUSTED',
                )
              }
              className="inline-flex items-center gap-2 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {profile.trustStatus === 'TRUSTED'
                ? 'Test as Standard Partner (Requires Moderation Review)'
                : 'Test as Trusted Partner (Permits Direct Publishing)'}
            </button>
          </div>
        )}
      </div>

      {/* ─── Card 3: Public Organization Profile ───────────────────── */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-5 rounded-lg border border-border bg-card p-6"
      >
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            {t('publicProfileTitle')}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('publicProfileDesc')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="public-display-name"
              className="text-xs font-medium text-muted-foreground"
            >
              {t('displayName')}
            </label>
            <input
              id="public-display-name"
              disabled={!canManage}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              placeholder={t('displayNamePlaceholder')}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="public-bio-en"
              className="text-xs font-medium text-muted-foreground"
            >
              {t('bioEn')}
            </label>
            <textarea
              id="public-bio-en"
              rows={3}
              disabled={!canManage}
              className="w-full rounded-md border border-input bg-background p-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              value={bioEn}
              onChange={(e) => setBioEn(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="public-bio-ar"
              className="text-xs font-medium text-muted-foreground"
            >
              {t('bioAr')}
            </label>
            <textarea
              id="public-bio-ar"
              dir="rtl"
              rows={3}
              disabled={!canManage}
              className="w-full rounded-md border border-input bg-background p-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              value={bioAr}
              onChange={(e) => setBioAr(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="public-email"
              className="text-xs font-medium text-muted-foreground"
            >
              {t('publicEmail')}
            </label>
            <input
              id="public-email"
              type="email"
              dir="ltr"
              disabled={!canManage}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              value={publicEmail}
              onChange={(e) => setPublicEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="public-phone"
              className="text-xs font-medium text-muted-foreground"
            >
              {t('publicPhone')}
            </label>
            <input
              id="public-phone"
              dir="ltr"
              disabled={!canManage}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              value={publicPhone}
              onChange={(e) => setPublicPhone(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="public-cities"
              className="text-xs font-medium text-muted-foreground"
            >
              {t('cities')}
            </label>
            <input
              id="public-cities"
              disabled={!canManage}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              placeholder={t('citiesPlaceholder')}
              value={cities}
              onChange={(e) => setCities(e.target.value)}
            />
          </div>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button type="submit" loading={isUpdating}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {isUpdating ? tCommon('saving') : tCommon('save')}
            </Button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs text-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {tNotif('saved')}
              </span>
            )}
          </div>
        )}
      </form>

      {/* ─── Confirmation Dialogs ─────────────────────────────────── */}
      <ConfirmDialog
        open={confirmDialog === 'pause'}
        onOpenChange={(open) => !open && setConfirmDialog(null)}
        title={t('pauseConfirmTitle')}
        description={t('pauseConfirmDesc')}
        confirmLabel={t('pause')}
        cancelLabel={tCommon('cancel')}
        danger={false}
        onConfirm={async () => {
          await setParticipationStatus('PAUSED')
          setConfirmDialog(null)
        }}
      />

      <ConfirmDialog
        open={confirmDialog === 'withdraw'}
        onOpenChange={(open) => !open && setConfirmDialog(null)}
        title={t('withdrawConfirmTitle')}
        description={t('withdrawConfirmDesc')}
        confirmLabel={t('withdraw')}
        cancelLabel={tCommon('cancel')}
        danger={true}
        onConfirm={async () => {
          await setParticipationStatus('WITHDRAWN')
          setConfirmDialog(null)
        }}
      />
    </div>
  )
}

export function MarketplaceSettingsSection(props: { canManage: boolean }) {
  return (
    <PreviewOnly>
      <MarketplaceSettingsSectionScreen {...props} />
    </PreviewOnly>
  )
}
