'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useCreateCustomer, useUpdateCustomer } from '@/lib/hooks/use-customers'
import type { Customer, CustomerDetail } from '@/lib/types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer?: Customer | CustomerDetail | null
}

type FormValues = {
  fullName: string
  phone: string
  whatsapp: string
  email: string
  nationality: string
  country: string
  city: string
  address: string
  idNumber: string
  budgetMin: string
  budgetMax: string
  preferredLocation: string
  notes: string
}

const EMPTY_VALUES: FormValues = {
  fullName: '',
  phone: '',
  whatsapp: '',
  email: '',
  nationality: '',
  country: '',
  city: '',
  address: '',
  idNumber: '',
  budgetMin: '',
  budgetMax: '',
  preferredLocation: '',
  notes: '',
}

const inputCls =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const labelCls = 'mb-1 block text-xs font-medium text-muted-foreground text-start'

export function CustomerFormDialog({ open, onOpenChange, customer }: Props) {
  const t = useTranslations('customers')
  const tCommon = useTranslations('common')
  const isEdit = !!customer

  const createCustomer = useCreateCustomer()
  const updateCustomer = useUpdateCustomer(customer?.id ?? '')
  const [submitError, setSubmitError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = useForm<FormValues>({ defaultValues: EMPTY_VALUES })

  useEffect(() => {
    if (!open) return
    setSubmitError('')
    if (customer) {
      reset({
        fullName: customer.fullName ?? '',
        phone: customer.phone ?? '',
        whatsapp: customer.whatsapp ?? '',
        email: customer.email ?? '',
        nationality: customer.nationality ?? '',
        country: customer.country ?? '',
        city: customer.city ?? '',
        address: customer.address ?? '',
        idNumber: customer.idNumber ?? '',
        budgetMin: customer.budgetMin != null ? String(customer.budgetMin) : '',
        budgetMax: customer.budgetMax != null ? String(customer.budgetMax) : '',
        preferredLocation: (customer as Customer & { preferredLocation?: string | null }).preferredLocation ?? '',
        notes: (customer as Customer & { notes?: string | null }).notes ?? '',
      })
    } else {
      reset(EMPTY_VALUES)
    }
  }, [open, customer, reset])

  const onSubmit = async (v: FormValues) => {
    setSubmitError('')
    const payload: Record<string, unknown> = {
      fullName: v.fullName.trim(),
      phone: v.phone.trim() || undefined,
      whatsapp: v.whatsapp.trim() || undefined,
      email: v.email.trim() || undefined,
      nationality: v.nationality.trim() || undefined,
      country: v.country.trim() || undefined,
      city: v.city.trim() || undefined,
      address: v.address.trim() || undefined,
      idNumber: v.idNumber.trim() || undefined,
      budgetMin: v.budgetMin ? Number(v.budgetMin) : undefined,
      budgetMax: v.budgetMax ? Number(v.budgetMax) : undefined,
      preferredLocation: v.preferredLocation.trim() || undefined,
      notes: v.notes.trim() || undefined,
    }
    try {
      if (isEdit) {
        await updateCustomer.mutateAsync(payload)
      } else {
        await createCustomer.mutateAsync(payload)
      }
      onOpenChange(false)
    } catch {
      setSubmitError(t('errors.saveFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? t('editCustomer') : t('newCustomer')}</DialogTitle>
          <DialogDescription>{t('details')}</DialogDescription>
        </DialogHeader>

        {submitError && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="customer-fullName" className={labelCls}>
              {t('fields.fullName')} *
            </label>
            <input
              id="customer-fullName"
              {...register('fullName', { required: t('errors.nameRequired') })}
              placeholder={t('fields.fullNamePlaceholder')}
              className={inputCls}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-destructive">{errors.fullName.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="customer-phone" className={labelCls}>
                {t('fields.phone')}
              </label>
              <input
                id="customer-phone"
                dir="ltr"
                {...register('phone')}
                placeholder={t('fields.phonePlaceholder')}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="customer-whatsapp" className={labelCls}>
                {t('fields.whatsapp')}
              </label>
              <input
                id="customer-whatsapp"
                dir="ltr"
                {...register('whatsapp')}
                placeholder={t('fields.phonePlaceholder')}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="customer-email" className={labelCls}>
                {t('fields.email')}
              </label>
              <input
                id="customer-email"
                type="email"
                dir="ltr"
                {...register('email')}
                placeholder={t('fields.emailPlaceholder')}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="customer-idNumber" className={labelCls}>
                {t('fields.idNumber')}
              </label>
              <input
                id="customer-idNumber"
                dir="ltr"
                {...register('idNumber')}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="customer-nationality" className={labelCls}>
                {t('fields.nationality')}
              </label>
              <input id="customer-nationality" {...register('nationality')} className={inputCls} />
            </div>
            <div>
              <label htmlFor="customer-country" className={labelCls}>
                {t('fields.country')}
              </label>
              <input id="customer-country" {...register('country')} className={inputCls} />
            </div>
            <div>
              <label htmlFor="customer-city" className={labelCls}>
                {t('fields.city')}
              </label>
              <input id="customer-city" {...register('city')} className={inputCls} />
            </div>
          </div>

          <div>
            <label htmlFor="customer-address" className={labelCls}>
              {t('fields.address')}
            </label>
            <input id="customer-address" {...register('address')} className={inputCls} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="customer-budgetMin" className={labelCls}>
                {t('fields.budgetMin')}
              </label>
              <input
                id="customer-budgetMin"
                type="number"
                dir="ltr"
                min={0}
                {...register('budgetMin')}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="customer-budgetMax" className={labelCls}>
                {t('fields.budgetMax')}
              </label>
              <input
                id="customer-budgetMax"
                type="number"
                dir="ltr"
                min={0}
                {...register('budgetMax')}
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="customer-preferredLocation" className={labelCls}>
              {t('fields.preferredLocation')}
            </label>
            <input
              id="customer-preferredLocation"
              {...register('preferredLocation')}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="customer-notes" className={labelCls}>
              {t('fields.notes')}
            </label>
            <textarea
              id="customer-notes"
              rows={2}
              {...register('notes')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isEdit ? t('saveCustomer') : t('createCustomer')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
