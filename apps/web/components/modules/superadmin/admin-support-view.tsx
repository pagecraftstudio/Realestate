'use client'

import { useState, type FormEvent } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Megaphone, CheckCircle2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { badgeStyles } from '@/components/ui/badge'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { cn } from '@/lib/utils'
import type { PlatformAnnouncement, SupportTicket } from '@/lib/types-superadmin'

const SEVERITY_TONES: Record<PlatformAnnouncement['severity'], string> = {
  INFO: 'border-info/30 bg-info/10 text-info',
  WARNING: 'border-warning/35 bg-warning/15 text-warning font-medium',
  CRITICAL: 'border-destructive/35 bg-destructive/10 text-destructive font-semibold',
}

const TICKET_TONES: Record<SupportTicket['status'], string> = {
  OPEN: 'border-warning/35 bg-warning/15 text-warning font-medium',
  IN_PROGRESS: 'border-info/30 bg-info/10 text-info',
  RESOLVED: 'border-success/30 bg-success/10 text-success',
}

export function AdminSupportView() {
  const t = useTranslations('superadmin')
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const { formatDate } = useFormatters()
  const { announcements, tickets, createAnnouncement, isMutating } = useSuperadminState()

  const [titleEn, setTitleEn] = useState('')
  const [titleAr, setTitleAr] = useState('')
  const [bodyEn, setBodyEn] = useState('')
  const [bodyAr, setBodyAr] = useState('')
  const [severity, setSeverity] = useState<PlatformAnnouncement['severity']>('INFO')
  const [target, setTarget] = useState<PlatformAnnouncement['target']>('ALL_TENANTS')
  const [savedFlag, setSavedFlag] = useState(false)

  async function handlePublish(e: FormEvent) {
    e.preventDefault()
    if (!titleEn.trim() || !titleAr.trim() || !bodyEn.trim() || !bodyAr.trim()) return
    const now = new Date()
    const ends = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)
    await createAnnouncement({
      titleEn: titleEn.trim(),
      titleAr: titleAr.trim(),
      bodyEn: bodyEn.trim(),
      bodyAr: bodyAr.trim(),
      severity,
      target,
      startsAt: now.toISOString(),
      endsAt: ends.toISOString(),
    })
    setTitleEn('')
    setTitleAr('')
    setBodyEn('')
    setBodyAr('')
    setSavedFlag(true)
    setTimeout(() => setSavedFlag(false), 3000)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('support.title')}
        description={t('support.subtitle')}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* New Bilingual Announcement Form */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="typo-card-title">{t('support.newAnnouncement')}</h2>
          </div>

          <form onSubmit={handlePublish} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ann-title-en">{t('support.titleEn')}</Label>
                <Input
                  id="ann-title-en"
                  dir="ltr"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ann-title-ar">{t('support.titleAr')}</Label>
                <Input
                  id="ann-title-ar"
                  dir="rtl"
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ann-body-en">{t('support.bodyEn')}</Label>
              <Textarea
                id="ann-body-en"
                dir="ltr"
                rows={2}
                value={bodyEn}
                onChange={(e) => setBodyEn(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ann-body-ar">{t('support.bodyAr')}</Label>
              <Textarea
                id="ann-body-ar"
                dir="rtl"
                rows={2}
                value={bodyAr}
                onChange={(e) => setBodyAr(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ann-severity">{t('support.severity')}</Label>
                <select
                  id="ann-severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as PlatformAnnouncement['severity'])}
                  className="h-9 w-full rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="INFO">{t('support.severities.INFO')}</option>
                  <option value="WARNING">{t('support.severities.WARNING')}</option>
                  <option value="CRITICAL">{t('support.severities.CRITICAL')}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ann-target">{t('support.target')}</Label>
                <select
                  id="ann-target"
                  value={target}
                  onChange={(e) => setTarget(e.target.value as PlatformAnnouncement['target'])}
                  className="h-9 w-full rounded-md border border-input bg-surface px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="ALL_TENANTS">{t('support.targets.ALL_TENANTS')}</option>
                  <option value="MARKETPLACE_ACTIVE">{t('support.targets.MARKETPLACE_ACTIVE')}</option>
                  <option value="TRUSTED_ONLY">{t('support.targets.TRUSTED_ONLY')}</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" size="sm" loading={isMutating}>
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('support.publishNotice')}</span>
              </Button>
              {savedFlag && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('common.saved')}</span>
                </span>
              )}
            </div>
          </form>
        </section>

        {/* Active & Scheduled Notices */}
        <section className="space-y-3">
          <h2 className="typo-section-title">{t('support.activeAnnouncements')}</h2>
          <div className="space-y-3">
            {announcements.map((notice) => (
              <article
                key={notice.id}
                className="rounded-lg border border-border bg-card p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    {locale === 'ar' ? notice.titleAr : notice.titleEn}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <span className={cn(badgeStyles({ tone: 'neutral' }), SEVERITY_TONES[notice.severity])}>
                      {t(`support.severities.${notice.severity}`)}
                    </span>
                    <span className={cn(badgeStyles({ tone: 'neutral' }), 'border-border bg-muted text-muted-foreground')}>
                      {t(`support.targets.${notice.target}`)}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {locale === 'ar' ? notice.bodyAr : notice.bodyEn}
                </p>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 tabular-nums">
                  <span>{notice.createdBy}</span>
                  <span>
                    {formatDate(notice.startsAt)} → {formatDate(notice.endsAt)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Partner Support Ticket Queue */}
      <section className="space-y-3">
        <h2 className="typo-section-title">{t('support.supportQueue')}</h2>
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('organizations.cols.organization')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('audit.cols.target')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('listings.cols.status')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('audit.cols.timestamp')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {tickets.map((ticket) => (
              <tr key={ticket.id} className="text-[13px] transition-colors hover:bg-muted/40">
                <td className="px-4 py-3 font-medium text-foreground">
                  {ticket.organizationName}
                </td>
                <td className="px-4 py-3 text-xs text-foreground">
                  <span className="font-mono text-muted-foreground me-2">{ticket.id}</span>
                  <span>{ticket.subject}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={cn(badgeStyles({ tone: 'neutral' }), TICKET_TONES[ticket.status])}>
                    {t(`support.ticketStatuses.${ticket.status}`)}
                  </span>
                </td>
                <td className="px-4 py-3 text-end whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                  {formatDate(ticket.updatedAt)}
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTableCard>
      </section>
    </div>
  )
}
