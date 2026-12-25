'use client'
import { useEffect } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useForm } from 'react-hook-form'
import { useLocale, useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { useCreateLead, useUpdateLead } from '@/lib/hooks/use-leads'
import { getLocaleDirection } from '@/i18n/config'
import type { Lead } from '@/lib/types'

const SOURCES = [
  'WEBSITE', 'FACEBOOK', 'INSTAGRAM', 'WHATSAPP', 'GOOGLE_ADS',
  'PROPERTY_PORTAL', 'REFERRAL', 'PHONE', 'WALK_IN', 'MANUAL', 'IMPORT', 'OTHER',
]
const TEMPERATURES = ['HOT', 'WARM', 'COLD']
const STATUSES = [
  'NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'VIEWING_SCHEDULED',
  'VIEWING_COMPLETED', 'NEGOTIATION', 'RESERVED', 'WON', 'LOST',
]
const PROPERTY_TYPES = ['RESIDENTIAL', 'COMMERCIAL', 'ADMINISTRATIVE', 'RETAIL', 'LAND', 'OTHER']
const PURPOSES = ['OWN_USE', 'INVESTMENT', 'RENTAL', 'RESALE', 'UNDECIDED']
const FINANCING = ['CASH', 'MORTGAGE', 'INSTALLMENT', 'UNDECIDED']

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  lead?: Lead | null
}

type FormValues = {
  fullName: string; phone: string; whatsapp: string; email: string
  country: string; city: string; source: string; status: string; temperature: string
  budgetMin: string; budgetMax: string; preferredType: string
  preferredLocation: string; bedrooms: string; purchasePurpose: string
  financingPref: string; notes: string; nextFollowupAt: string
}

export function LeadFormDialog({ open, onOpenChange, lead }: Props) {
  const t = useTranslations('leads')
  const tCommon = useTranslations('common')
  const tDialogs = useTranslations('dialogs')
  const tSettings = useTranslations('settings')
  const locale = useLocale()
  const dir = getLocaleDirection(locale)

  const isEdit = !!lead
  const create = useCreateLead()
  const update = useUpdateLead(lead?.id ?? '')

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<FormValues>({
    defaultValues: {
      source: 'MANUAL', status: 'NEW', temperature: 'COLD',
    },
  })

  useEffect(() => {
    if (lead) {
      reset({
        fullName: lead.fullName,
        phone: lead.phone ?? '',
        whatsapp: lead.whatsapp ?? '',
        email: lead.email ?? '',
        country: lead.country ?? '',
        city: lead.city ?? '',
        source: lead.source,
        status: lead.status,
        temperature: lead.temperature,
        budgetMin: lead.budgetMin ?? '',
        budgetMax: lead.budgetMax ?? '',
        preferredType: lead.preferredType ?? '',
        preferredLocation: lead.preferredLocation ?? '',
        bedrooms: lead.bedrooms?.toString() ?? '',
        purchasePurpose: lead.purchasePurpose ?? '',
        financingPref: lead.financingPref ?? '',
        notes: lead.notes ?? '',
        nextFollowupAt: lead.nextFollowupAt ? lead.nextFollowupAt.slice(0, 16) : '',
      })
    } else {
      reset({ source: 'MANUAL', status: 'NEW', temperature: 'COLD' })
    }
  }, [lead, reset])

  const onSubmit = async (values: FormValues) => {
    const payload = {
      ...values,
      budgetMin: values.budgetMin ? Number(values.budgetMin) : undefined,
      budgetMax: values.budgetMax ? Number(values.budgetMax) : undefined,
      bedrooms: values.bedrooms ? Number(values.bedrooms) : undefined,
      nextFollowupAt: values.nextFollowupAt ? new Date(values.nextFollowupAt).toISOString() : undefined,
      phone: values.phone || undefined,
      whatsapp: values.whatsapp || undefined,
      email: values.email || undefined,
      preferredType: values.preferredType || undefined,
      purchasePurpose: values.purchasePurpose || undefined,
      financingPref: values.financingPref || undefined,
    }

    if (isEdit) {
      await update.mutateAsync(payload)
    } else {
      await create.mutateAsync(payload)
    }
    onOpenChange(false)
  }

  const inputCls = 'w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
  const labelCls = 'block text-xs font-medium text-muted-foreground mb-1 text-start'

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 z-50" />
        <Dialog.Content
          dir={dir}
          className="fixed inset-y-0 end-0 z-50 w-full max-w-lg bg-card border-s border-border shadow-2xl overflow-y-auto text-start"
        >
          <div className="flex items-center justify-between p-5 border-b border-border">
            <Dialog.Title className="font-semibold text-foreground">
              {isEdit ? t('editLead') : t('newLead')}
            </Dialog.Title>
            <Dialog.Close
              aria-label={tDialogs('closeDialog')}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
            {/* Contact */}
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              {t('sections.contactInfo')}
            </p>
            <div>
              <label className={labelCls}>{t('fields.fullName')} *</label>
              <input
                {...register('fullName', { required: true })}
                className={inputCls}
                placeholder={t('fields.fullNamePlaceholder')}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>{t('fields.phone')}</label>
                <input
                  {...register('phone')}
                  dir="ltr"
                  className={inputCls}
                  placeholder={t('fields.phonePlaceholder')}
                />
              </div>
              <div>
                <label className={labelCls}>{t('fields.whatsapp')}</label>
                <input
                  {...register('whatsapp')}
                  dir="ltr"
                  className={inputCls}
                  placeholder={t('fields.phonePlaceholder')}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>{t('fields.email')}</label>
              <input
                {...register('email')}
                type="email"
                dir="ltr"
                className={inputCls}
                placeholder={t('fields.emailPlaceholder')}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>{t('fields.country')}</label>
                <input {...register('country')} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>{t('fields.city')}</label>
                <input {...register('city')} className={inputCls} />
              </div>
            </div>

            {/* Source + Status */}
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide pt-2">
              {t('sections.leadInfo')}
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>{t('fields.source')}</label>
                <select {...register('source')} className={inputCls}>
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>{t(`sources.${s}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>{t('fields.status')}</label>
                <select {...register('status')} className={inputCls}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{t(`statuses.${s}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>{t('fields.temperature')}</label>
                <select {...register('temperature')} className={inputCls}>
                  {TEMPERATURES.map((temp) => (
                    <option key={temp} value={temp}>{t(`temperatures.${temp}`)}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Requirements */}
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide pt-2">
              {t('sections.requirements')}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>{t('fields.budgetMin')}</label>
                <input {...register('budgetMin')} type="number" dir="ltr" className={inputCls} placeholder="0" />
              </div>
              <div>
                <label className={labelCls}>{t('fields.budgetMax')}</label>
                <input {...register('budgetMax')} type="number" dir="ltr" className={inputCls} placeholder="0" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>{t('fields.propertyType')}</label>
                <select {...register('preferredType')} className={inputCls}>
                  <option value="">{t('any')}</option>
                  {PROPERTY_TYPES.map((pt) => (
                    <option key={pt} value={pt}>{t(`propertyTypes.${pt}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>{t('fields.bedrooms')}</label>
                <input {...register('bedrooms')} type="number" min="0" dir="ltr" className={inputCls} />
              </div>
            </div>
            <div>
              <label className={labelCls}>{t('fields.preferredLocation')}</label>
              <input
                {...register('preferredLocation')}
                className={inputCls}
                placeholder={t('fields.preferredLocationPlaceholder')}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>{t('fields.purpose')}</label>
                <select {...register('purchasePurpose')} className={inputCls}>
                  <option value="">—</option>
                  {PURPOSES.map((p) => (
                    <option key={p} value={p}>{t(`purposes.${p}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>{t('fields.financing')}</label>
                <select {...register('financingPref')} className={inputCls}>
                  <option value="">—</option>
                  {FINANCING.map((f) => (
                    <option key={f} value={f}>{t(`financingOptions.${f}`)}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Notes + Follow-up */}
            <div>
              <label className={labelCls}>{t('fields.notes')}</label>
              <textarea {...register('notes')} rows={3} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('fields.nextFollowup')}</label>
              <input {...register('nextFollowupAt')} type="datetime-local" dir="ltr" className={inputCls} />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted transition-colors"
              >
                {tCommon('cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
              >
                {isSubmitting ? tSettings('saving') : isEdit ? tSettings('save') : t('createLead')}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
