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
import { useCreateProject } from '@/lib/hooks/use-projects'

const PROPERTY_TYPES = ['RESIDENTIAL', 'COMMERCIAL', 'ADMINISTRATIVE', 'RETAIL', 'LAND', 'OTHER'] as const
const PROJECT_STATUSES = ['PLANNING', 'UNDER_CONSTRUCTION', 'READY', 'COMPLETED', 'ON_HOLD'] as const

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type FormValues = {
  name: string
  developer: string
  propertyType: string
  status: string
  country: string
  city: string
  district: string
  address: string
  startingPrice: string
  completionDate: string
  description: string
}

const inputCls =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const labelCls = 'mb-1 block text-xs font-medium text-muted-foreground text-start'

export function ProjectFormDialog({ open, onOpenChange }: Props) {
  const t = useTranslations('projects')
  const tCommon = useTranslations('common')
  const create = useCreateProject()
  const [submitError, setSubmitError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = useForm<FormValues>({
    defaultValues: { propertyType: 'RESIDENTIAL', status: 'PLANNING' },
  })

  useEffect(() => {
    if (open) {
      setSubmitError('')
      reset({
        name: '',
        developer: '',
        propertyType: 'RESIDENTIAL',
        status: 'PLANNING',
        country: '',
        city: '',
        district: '',
        address: '',
        startingPrice: '',
        completionDate: '',
        description: '',
      })
    }
  }, [open, reset])

  const onSubmit = async (v: FormValues) => {
    setSubmitError('')
    try {
      await create.mutateAsync({
        name: v.name.trim(),
        developer: v.developer.trim() || undefined,
        propertyType: v.propertyType,
        status: v.status,
        country: v.country.trim() || undefined,
        city: v.city.trim() || undefined,
        district: v.district.trim() || undefined,
        address: v.address.trim() || undefined,
        startingPrice: v.startingPrice ? Number(v.startingPrice) : undefined,
        completionDate: v.completionDate ? new Date(v.completionDate).toISOString() : undefined,
        description: v.description.trim() || undefined,
      })
      onOpenChange(false)
    } catch {
      setSubmitError(t('errors.createFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('newProject')}</DialogTitle>
          <DialogDescription>{t('noProjectsDesc')}</DialogDescription>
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
            <label htmlFor="project-name" className={labelCls}>
              {t('fields.name')} *
            </label>
            <input
              id="project-name"
              {...register('name', { required: t('errors.nameRequired') })}
              placeholder={t('fields.namePlaceholder')}
              className={inputCls}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="project-developer" className={labelCls}>
                {t('fields.developer')}
              </label>
              <input
                id="project-developer"
                {...register('developer')}
                placeholder={t('fields.developerPlaceholder')}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="project-startingPrice" className={labelCls}>
                {t('fields.startingPrice')}
              </label>
              <input
                id="project-startingPrice"
                type="number"
                dir="ltr"
                min={0}
                {...register('startingPrice')}
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="project-propertyType" className={labelCls}>
                {t('fields.propertyType')}
              </label>
              <select id="project-propertyType" {...register('propertyType')} className={inputCls}>
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {t(`propertyTypes.${pt}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="project-status" className={labelCls}>
                {t('fields.status')}
              </label>
              <select id="project-status" {...register('status')} className={inputCls}>
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`statuses.${s}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="project-country" className={labelCls}>
                {t('fields.country')}
              </label>
              <input id="project-country" {...register('country')} className={inputCls} />
            </div>
            <div>
              <label htmlFor="project-city" className={labelCls}>
                {t('fields.city')}
              </label>
              <input id="project-city" {...register('city')} className={inputCls} />
            </div>
            <div>
              <label htmlFor="project-district" className={labelCls}>
                {t('fields.district')}
              </label>
              <input id="project-district" {...register('district')} className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="project-address" className={labelCls}>
                {t('fields.address')}
              </label>
              <input id="project-address" {...register('address')} className={inputCls} />
            </div>
            <div>
              <label htmlFor="project-completionDate" className={labelCls}>
                {t('fields.completionDate')}
              </label>
              <input
                id="project-completionDate"
                type="date"
                dir="ltr"
                {...register('completionDate')}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor="project-description" className={labelCls}>
              {t('fields.description')}
            </label>
            <textarea
              id="project-description"
              rows={2}
              {...register('description')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('creating') : t('createProject')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
