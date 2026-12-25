'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Save, CheckCircle2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import type { PlatformSettings } from '@/lib/types-superadmin'

export function AdminSettingsView() {
  const t = useTranslations('superadmin')
  const locale = useLocale() === 'ar' ? 'ar' : 'en'
  const { settings, updateSettings, isMutating } = useSuperadminState()

  const [draft, setDraft] = useState<PlatformSettings>(settings)
  const [savedFlag, setSavedFlag] = useState(false)

  useEffect(() => {
    setDraft(settings)
  }, [settings])

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    await updateSettings(draft)
    setSavedFlag(true)
    setTimeout(() => setSavedFlag(false), 3000)
  }

  function toggleChecklistItem(id: string) {
    setDraft((prev) => ({
      ...prev,
      checklistItems: prev.checklistItems.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item,
      ),
    }))
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        title={t('settings.title')}
        description={t('settings.subtitle')}
        actions={
          <div className="flex items-center gap-3">
            {savedFlag && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('common.saved')}</span>
              </span>
            )}
            <Button type="submit" size="sm" loading={isMutating}>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.save')}</span>
            </Button>
          </div>
        }
      />

      {/* Maintenance Banner */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="typo-card-title">{t('settings.maintenanceTitle')}</h2>
            <p className="text-xs text-muted-foreground">{t('settings.maintenanceDesc')}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Label htmlFor="maintenance-toggle" className="text-xs cursor-pointer">
              {t('settings.maintenanceEnabled')}
            </Label>
            <Switch
              id="maintenance-toggle"
              checked={draft.maintenanceEnabled}
              onCheckedChange={(checked) =>
                setDraft((prev) => ({ ...prev, maintenanceEnabled: checked }))
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="maintenance-en">{t('settings.maintenanceEn')}</Label>
            <Textarea
              id="maintenance-en"
              dir="ltr"
              rows={2}
              value={draft.maintenanceMessageEn}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, maintenanceMessageEn: e.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="maintenance-ar">{t('settings.maintenanceAr')}</Label>
            <Textarea
              id="maintenance-ar"
              dir="rtl"
              rows={2}
              value={draft.maintenanceMessageAr}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, maintenanceMessageAr: e.target.value }))
              }
            />
          </div>
        </div>
      </section>

      {/* Moderation & Display Defaults */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <h2 className="typo-card-title">{t('settings.defaultsTitle')}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="default-page-size">{t('settings.defaultPageSize')}</Label>
            <Input
              id="default-page-size"
              type="number"
              min={10}
              max={100}
              value={draft.defaultPageSize}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultPageSize: Math.max(10, Number(e.target.value) || 25),
                }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sla-target-hours">{t('settings.slaTargetHours')}</Label>
            <Input
              id="sla-target-hours"
              type="number"
              min={4}
              max={168}
              value={draft.slaTargetHours}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  slaTargetHours: Math.max(4, Number(e.target.value) || 24),
                }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="auto-pause-strikes">{t('settings.autoPauseAfterStrikes')}</Label>
            <Input
              id="auto-pause-strikes"
              type="number"
              min={1}
              max={10}
              value={draft.autoPauseAfterStrikes}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  autoPauseAfterStrikes: Math.max(1, Number(e.target.value) || 3),
                }))
              }
            />
          </div>
        </div>
      </section>

      {/* Prohibited Content Guidelines */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <h2 className="typo-card-title">{t('settings.guidelinesTitle')}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="guidelines-en">{t('settings.guidelinesEn')}</Label>
            <Textarea
              id="guidelines-en"
              dir="ltr"
              rows={3}
              value={draft.guidelinesEn}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, guidelinesEn: e.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="guidelines-ar">{t('settings.guidelinesAr')}</Label>
            <Textarea
              id="guidelines-ar"
              dir="rtl"
              rows={3}
              value={draft.guidelinesAr}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, guidelinesAr: e.target.value }))
              }
            />
          </div>
        </div>
      </section>

      {/* Active Review Checklist Criteria */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <h2 className="typo-card-title">{t('settings.checklistTitle')}</h2>
        <div className="divide-y divide-border">
          {draft.checklistItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  {locale === 'ar' ? item.labelAr : item.labelEn}
                </p>
                <p className="text-xs text-muted-foreground">
                  {locale === 'ar' ? item.labelEn : item.labelAr}
                </p>
              </div>
              <Switch
                aria-label={locale === 'ar' ? item.labelAr : item.labelEn}
                checked={item.enabled}
                onCheckedChange={() => toggleChecklistItem(item.id)}
              />
            </div>
          ))}
        </div>
      </section>
    </form>
  )
}
