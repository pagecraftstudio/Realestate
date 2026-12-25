'use client'
import { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useCreateViewing } from '@/lib/hooks/use-viewings'
import { useLeads } from '@/lib/hooks/use-leads'
import { useUnits } from '@/lib/hooks/use-units'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/shared/searchable-select'

interface Props {
  open: boolean
  onClose: () => void
  prefillLeadId?: string
  prefillCustomerId?: string
  prefillUnitId?: string
}

const inputCls =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const labelCls = 'mb-1 block text-xs font-medium text-muted-foreground'

export function ViewingScheduleDialog({
  open,
  onClose,
  prefillLeadId,
  prefillCustomerId,
  prefillUnitId,
}: Props) {
  const t = useTranslations('viewings')
  const tCommon = useTranslations('common')
  const create = useCreateViewing()
  const { data: leadsData, isLoading: leadsLoading } = useLeads({ limit: 100 })
  const { data: unitsData, isLoading: unitsLoading } = useUnits({ limit: 100 })

  const [form, setForm] = useState({
    leadId: prefillLeadId ?? '',
    customerId: prefillCustomerId ?? '',
    unitId: prefillUnitId ?? '',
    scheduledAt: '',
    location: '',
    notes: '',
  })
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setError('')
      setForm({
        leadId: prefillLeadId ?? '',
        customerId: prefillCustomerId ?? '',
        unitId: prefillUnitId ?? '',
        scheduledAt: '',
        location: '',
        notes: '',
      })
    }
  }, [open, prefillLeadId, prefillCustomerId, prefillUnitId])

  const leadOptions = useMemo(
    () =>
      (leadsData?.data ?? []).map((l) => ({
        value: l.id,
        label: l.fullName,
        subtitle: l.phone ?? l.email ?? undefined,
      })),
    [leadsData],
  )
  const unitOptions = useMemo(
    () =>
      (unitsData?.data ?? []).map((u) => ({
        value: u.id,
        label: `${u.unitNumber}${u.project?.name ? ` · ${u.project.name}` : ''}`,
      })),
    [unitsData],
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.scheduledAt) {
      setError(t('errors.scheduledAtRequired'))
      return
    }
    try {
      await create.mutateAsync({
        ...(form.leadId ? { leadId: form.leadId } : {}),
        ...(form.customerId ? { customerId: form.customerId } : {}),
        ...(form.unitId ? { unitId: form.unitId } : {}),
        scheduledAt: form.scheduledAt,
        ...(form.location ? { location: form.location } : {}),
        ...(form.notes ? { notes: form.notes } : {}),
      })
      onClose()
    } catch {
      setError(t('errors.scheduleFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('schedule')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {!prefillLeadId && !prefillCustomerId && (
            <div>
              <label className={labelCls}>
                {t('fields.leadId')} <span className="font-normal">({t('fields.leadIdHint')})</span>
              </label>
              <SearchableSelect
                options={leadOptions}
                value={form.leadId}
                onChange={(val) => setForm((f) => ({ ...f, leadId: val }))}
                placeholder={t('fields.selectLead')}
                searchPlaceholder={tCommon('searchOptions')}
                emptyLabel={tCommon('noMatches')}
                clearLabel={tCommon('clearSelection')}
                loading={leadsLoading}
                loadingLabel={tCommon('loading')}
                allowClear
              />
            </div>
          )}

          {!prefillUnitId && (
            <div>
              <label className={labelCls}>{t('fields.unitId')}</label>
              <SearchableSelect
                options={unitOptions}
                value={form.unitId}
                onChange={(val) => setForm((f) => ({ ...f, unitId: val }))}
                placeholder={t('fields.selectUnit')}
                searchPlaceholder={tCommon('searchOptions')}
                emptyLabel={tCommon('noMatches')}
                clearLabel={tCommon('clearSelection')}
                loading={unitsLoading}
                loadingLabel={tCommon('loading')}
                allowClear
              />
            </div>
          )}

          <div>
            <label htmlFor="viewing-scheduledAt" className={labelCls}>
              {t('scheduledAt')} *
            </label>
            <input
              id="viewing-scheduledAt"
              type="datetime-local"
              dir="ltr"
              value={form.scheduledAt}
              onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
              required
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="viewing-location" className={labelCls}>{t('location')}</label>
            <input
              id="viewing-location"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder={t('fields.locationPlaceholder')}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="viewing-notes" className={labelCls}>{t('fields.notes')}</label>
            <textarea
              id="viewing-notes"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              rows={2}
              placeholder={t('fields.notesPlaceholder')}
              className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? t('scheduling') : t('scheduleSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
