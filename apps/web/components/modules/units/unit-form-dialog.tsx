'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useCreateUnit, useUpdateUnit } from '@/lib/hooks/use-units'
import { useProjects } from '@/lib/hooks/use-projects'
import type { Unit, UnitStatus, UnitType } from '@/lib/types-20b'

const UNIT_TYPES: UnitType[] = [
  'APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE',
  'STUDIO', 'OFFICE', 'SHOP', 'WAREHOUSE', 'LAND_PLOT', 'OTHER',
]
const FINISHINGS = ['UNFINISHED', 'SEMI_FINISHED', 'FULLY_FINISHED', 'FURNISHED', 'SUPER_LUX'] as const
const STATUSES: UnitStatus[] = [
  'AVAILABLE', 'ON_HOLD', 'RESERVED', 'CONTRACTED', 'SOLD', 'RENTED', 'UNAVAILABLE',
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  unit?: Unit | null
  defaultProjectId?: string
}

type FormValues = {
  projectId: string
  unitNumber: string
  unitType: string
  finishing: string
  status: string
  price: string
  area: string
  bedrooms: string
  bathrooms: string
  parking: string
  view: string
  orientation: string
  notes: string
}

const inputCls =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const labelCls = 'mb-1 block text-xs font-medium text-muted-foreground text-start'

export function UnitFormDialog({ open, onOpenChange, unit, defaultProjectId }: Props) {
  const t = useTranslations('units')
  const tCommon = useTranslations('common')
  const isEdit = !!unit
  const { data: projects } = useProjects({ limit: 100 })
  const createUnit = useCreateUnit()
  const updateUnit = useUpdateUnit(unit?.id ?? '')
  const [submitError, setSubmitError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = useForm<FormValues>({
    defaultValues: {
      projectId: defaultProjectId ?? '',
      unitType: 'APARTMENT',
      finishing: 'UNFINISHED',
      status: 'AVAILABLE',
      parking: '0',
    },
  })

  useEffect(() => {
    if (!open) return
    setSubmitError('')
    if (unit) {
      reset({
        projectId: unit.project?.id ?? defaultProjectId ?? '',
        unitNumber: unit.unitNumber ?? '',
        unitType: unit.unitType ?? 'APARTMENT',
        finishing: unit.finishing ?? 'UNFINISHED',
        status: unit.status ?? 'AVAILABLE',
        price: unit.price != null ? String(unit.price) : '',
        area: unit.area != null ? String(unit.area) : '',
        bedrooms: unit.bedrooms != null ? String(unit.bedrooms) : '',
        bathrooms: unit.bathrooms != null ? String(unit.bathrooms) : '',
        parking: unit.parking != null ? String(unit.parking) : '0',
        view: unit.view ?? '',
        orientation: (unit as Unit & { orientation?: string | null }).orientation ?? '',
        notes: unit.notes ?? '',
      })
    } else {
      reset({
        projectId: defaultProjectId ?? '',
        unitNumber: '',
        unitType: 'APARTMENT',
        finishing: 'UNFINISHED',
        status: 'AVAILABLE',
        price: '',
        area: '',
        bedrooms: '',
        bathrooms: '',
        parking: '0',
        view: '',
        orientation: '',
        notes: '',
      })
    }
  }, [open, unit, defaultProjectId, reset])

  const onSubmit = async (v: FormValues) => {
    setSubmitError('')
    if (!isEdit && !v.projectId) {
      setSubmitError(t('errors.projectRequired'))
      return
    }
    const price = Number(v.price)
    if (!price || price <= 0) {
      setSubmitError(t('errors.priceRequired'))
      return
    }

    const commonPayload: Record<string, unknown> = {
      unitNumber: v.unitNumber.trim(),
      unitType: v.unitType,
      finishing: v.finishing,
      price,
      area: v.area ? Number(v.area) : undefined,
      bedrooms: v.bedrooms !== '' ? Number(v.bedrooms) : undefined,
      bathrooms: v.bathrooms !== '' ? Number(v.bathrooms) : undefined,
      parking: v.parking !== '' ? Number(v.parking) : 0,
      view: v.view.trim() || undefined,
      orientation: v.orientation.trim() || undefined,
      notes: v.notes.trim() || undefined,
    }

    try {
      if (isEdit) {
        await updateUnit.mutateAsync({ ...commonPayload, status: v.status })
      } else {
        await createUnit.mutateAsync({ ...commonPayload, projectId: v.projectId })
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
          <DialogTitle>{isEdit ? t('editUnit') : t('newUnit')}</DialogTitle>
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
          {!isEdit && (
            <div>
              <label htmlFor="unit-project" className={labelCls}>
                {t('fields.project')} *
              </label>
              <select id="unit-project" {...register('projectId')} className={inputCls}>
                <option value="">{t('fields.selectProject')}</option>
                {projects?.data?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="unit-number" className={labelCls}>
                {t('fields.unitNumber')} *
              </label>
              <input
                id="unit-number"
                dir="ltr"
                {...register('unitNumber', { required: t('errors.unitNumberRequired') })}
                placeholder={t('fields.unitNumberPlaceholder')}
                className={`${inputCls} text-start tabular-nums`}
              />
              {errors.unitNumber && (
                <p className="mt-1 text-xs text-destructive">{errors.unitNumber.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="unit-price" className={labelCls}>
                {t('fields.price')} *
              </label>
              <input
                id="unit-price"
                type="number"
                dir="ltr"
                min={1}
                step="any"
                {...register('price', { required: t('errors.priceRequired') })}
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="unit-type" className={labelCls}>
                {t('fields.unitType')}
              </label>
              <select id="unit-type" {...register('unitType')} className={inputCls}>
                {UNIT_TYPES.map((ut) => (
                  <option key={ut} value={ut}>
                    {t(`types.${ut}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="unit-finishing" className={labelCls}>
                {t('fields.finishing')}
              </label>
              <select id="unit-finishing" {...register('finishing')} className={inputCls}>
                {FINISHINGS.map((f) => (
                  <option key={f} value={f}>
                    {t(`finishings.${f}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isEdit && (
            <div>
              <label htmlFor="unit-status" className={labelCls}>
                {t('fields.status')}
              </label>
              <select id="unit-status" {...register('status')} className={inputCls}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`statuses.${s}`)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="unit-area" className={labelCls}>
                {t('fields.area')}
              </label>
              <input id="unit-area" type="number" dir="ltr" min={0} step="any" {...register('area')} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label htmlFor="unit-beds" className={labelCls}>
                {t('fields.bedrooms')}
              </label>
              <input id="unit-beds" type="number" dir="ltr" min={0} {...register('bedrooms')} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label htmlFor="unit-baths" className={labelCls}>
                {t('fields.bathrooms')}
              </label>
              <input id="unit-baths" type="number" dir="ltr" min={0} {...register('bathrooms')} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label htmlFor="unit-parking" className={labelCls}>
                {t('fields.parking')}
              </label>
              <input id="unit-parking" type="number" dir="ltr" min={0} {...register('parking')} className={`${inputCls} tabular-nums`} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="unit-view" className={labelCls}>
                {t('fields.view')}
              </label>
              <input id="unit-view" {...register('view')} className={inputCls} />
            </div>
            <div>
              <label htmlFor="unit-orientation" className={labelCls}>
                {t('fields.orientation')}
              </label>
              <input id="unit-orientation" {...register('orientation')} className={inputCls} />
            </div>
          </div>

          <div>
            <label htmlFor="unit-notes" className={labelCls}>
              {t('fields.notes')}
            </label>
            <textarea
              id="unit-notes"
              rows={2}
              {...register('notes')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('saving') : isEdit ? t('saveUnit') : t('createUnit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
