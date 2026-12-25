'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslations } from 'next-intl'
import { CheckCircle2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'

const demoSchema = z.object({
  fullName:  z.string().min(2),
  workEmail: z.string().email(),
  phone:     z.string().optional(),
  company:   z.string().min(2),
  role:      z.string().optional(),
  teamSize:  z.string().optional(),
  market:    z.string().optional(),
  message:   z.string().min(10),
})

type DemoFormData = z.infer<typeof demoSchema>

export function DemoForm() {
  const t = useTranslations('marketingSite.contactPage')
  const [submitted, setSubmitted] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<DemoFormData>({
    resolver: zodResolver(demoSchema),
    defaultValues: {
      fullName:  '',
      workEmail: '',
      phone:     '',
      company:   '',
      role:      '',
      teamSize:  'medium',
      market:    '',
      message:   '',
    },
  })

  async function onSubmit(_data: DemoFormData) {
    // Simulated demo inquiry submission (backend endpoint will be integrated in Workstream F)
    await new Promise((resolve) => setTimeout(resolve, 600))
    setSubmitted(true)
    reset()
  }

  if (submitted) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-success/30 bg-success/10 p-8 text-center"
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-success/20 text-success">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">{t('successTitle')}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('successBody')}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setSubmitted(false)}
          className="mt-6"
        >
          Send another inquiry
        </Button>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8"
    >
      <h3 className="text-base font-semibold text-foreground">{t('formTitle')}</h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Full Name */}
        <div className="space-y-1.5">
          <label htmlFor="fullName" className="text-xs font-medium text-foreground">
            {t('fields.fullName')} <span className="text-destructive">*</span>
          </label>
          <input
            id="fullName"
            type="text"
            placeholder={t('placeholders.fullName')}
            aria-invalid={!!errors.fullName}
            aria-describedby={errors.fullName ? 'fullName-error' : undefined}
            {...register('fullName')}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {errors.fullName && (
            <p id="fullName-error" className="text-xs text-destructive">
              {t('errors.fullName')}
            </p>
          )}
        </div>

        {/* Work Email */}
        <div className="space-y-1.5">
          <label htmlFor="workEmail" className="text-xs font-medium text-foreground">
            {t('fields.workEmail')} <span className="text-destructive">*</span>
          </label>
          <input
            id="workEmail"
            type="email"
            dir="ltr"
            placeholder={t('placeholders.workEmail')}
            aria-invalid={!!errors.workEmail}
            aria-describedby={errors.workEmail ? 'workEmail-error' : undefined}
            {...register('workEmail')}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {errors.workEmail && (
            <p id="workEmail-error" className="text-xs text-destructive">
              {t('errors.workEmail')}
            </p>
          )}
        </div>

        {/* Phone / WhatsApp */}
        <div className="space-y-1.5">
          <label htmlFor="phone" className="text-xs font-medium text-foreground">
            {t('fields.phone')}
          </label>
          <input
            id="phone"
            type="tel"
            dir="ltr"
            placeholder={t('placeholders.phone')}
            {...register('phone')}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {/* Company Name */}
        <div className="space-y-1.5">
          <label htmlFor="company" className="text-xs font-medium text-foreground">
            {t('fields.company')} <span className="text-destructive">*</span>
          </label>
          <input
            id="company"
            type="text"
            placeholder={t('placeholders.company')}
            aria-invalid={!!errors.company}
            aria-describedby={errors.company ? 'company-error' : undefined}
            {...register('company')}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {errors.company && (
            <p id="company-error" className="text-xs text-destructive">
              {t('errors.company')}
            </p>
          )}
        </div>

        {/* Role */}
        <div className="space-y-1.5">
          <label htmlFor="role" className="text-xs font-medium text-foreground">
            {t('fields.role')}
          </label>
          <input
            id="role"
            type="text"
            placeholder={t('placeholders.role')}
            {...register('role')}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {/* Team Size */}
        <div className="space-y-1.5">
          <label htmlFor="teamSize" className="text-xs font-medium text-foreground">
            {t('fields.teamSize')}
          </label>
          <select
            id="teamSize"
            {...register('teamSize')}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="small">{t('teamSizes.small')}</option>
            <option value="medium">{t('teamSizes.medium')}</option>
            <option value="large">{t('teamSizes.large')}</option>
            <option value="enterprise">{t('teamSizes.enterprise')}</option>
          </select>
        </div>
      </div>

      {/* Primary Market */}
      <div className="space-y-1.5">
        <label htmlFor="market" className="text-xs font-medium text-foreground">
          {t('fields.market')}
        </label>
        <input
          id="market"
          type="text"
          placeholder={t('placeholders.market')}
          {...register('market')}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {/* Message / Goals */}
      <div className="space-y-1.5">
        <label htmlFor="message" className="text-xs font-medium text-foreground">
          {t('fields.message')} <span className="text-destructive">*</span>
        </label>
        <textarea
          id="message"
          rows={3}
          placeholder={t('placeholders.message')}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? 'message-error' : undefined}
          {...register('message')}
          className="w-full rounded-md border border-input bg-background p-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {errors.message && (
          <p id="message-error" className="text-xs text-destructive">
            {t('errors.message')}
          </p>
        )}
      </div>

      <Button type="submit" disabled={isSubmitting} className="w-full">
        <Send className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        {isSubmitting ? t('submitting') : t('submit')}
      </Button>
    </form>
  )
}
