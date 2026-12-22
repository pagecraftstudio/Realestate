'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff } from 'lucide-react'
import { register as registerOrg } from '@/lib/auth'
import { getErrorMessage } from '@/lib/api'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

type FormData = {
  orgName: string
  orgSlug: string
  firstName: string
  lastName: string
  email: string
  password: string
}

export default function RegisterPage() {
  const router = useRouter()
  const t = useTranslations('auth')
  const [serverError, setServerError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const schema = useMemo(
    () =>
      z.object({
        orgName: z.string().min(2, t('validation.orgNameRequired')),
        orgSlug: z
          .string()
          .min(2, t('validation.orgSlugLength'))
          .regex(/^[a-z0-9-]+$/, t('validation.orgSlugFormat')),
        firstName: z.string().min(1, t('validation.firstNameRequired')),
        lastName: z.string().min(1, t('validation.lastNameRequired')),
        email: z.string().email(t('validation.invalidEmail')),
        password: z
          .string()
          .min(8, t('validation.passwordMin'))
          .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, t('validation.passwordStrength')),
      }),
    [t],
  )

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  function handleOrgNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const name = e.target.value
    setValue('orgName', name, { shouldValidate: Boolean(errors.orgName) })
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    setValue('orgSlug', slug, { shouldValidate: Boolean(errors.orgSlug) })
  }

  async function onSubmit(data: FormData) {
    setServerError(null)
    try {
      await registerOrg(data)
      router.push('/dashboard')
    } catch (err) {
      setServerError(getErrorMessage(err))
    }
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-1.5">
        <h1 className="text-balance text-[24px] font-semibold leading-tight tracking-tight text-foreground">
          {t('createOrgTitle')}
        </h1>
        <p className="typo-body-secondary">{t('createOrgSubtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <section className="space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t('orgSection')}
          </h2>

          <FormField
            id="register-org-name"
            label={t('orgName')}
            error={errors.orgName?.message}
            required
          >
            <Input
              {...register('orgName')}
              onChange={handleOrgNameChange}
              placeholder={t('orgNamePlaceholder')}
            />
          </FormField>

          <FormField
            id="register-org-slug"
            label={t('orgSlug')}
            description={t('orgSlugHint')}
            error={errors.orgSlug?.message}
            required
          >
            <Input
              {...register('orgSlug')}
              dir="ltr"
              placeholder={t('orgSlugPlaceholder')}
              className="font-mono text-xs text-start"
            />
          </FormField>
        </section>

        <Separator />

        <section className="space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t('adminSection')}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              id="register-first-name"
              label={t('firstName')}
              error={errors.firstName?.message}
              required
            >
              <Input
                {...register('firstName')}
                autoComplete="given-name"
                placeholder={t('firstNamePlaceholder')}
              />
            </FormField>

            <FormField
              id="register-last-name"
              label={t('lastName')}
              error={errors.lastName?.message}
              required
            >
              <Input
                {...register('lastName')}
                autoComplete="family-name"
                placeholder={t('lastNamePlaceholder')}
              />
            </FormField>
          </div>

          <FormField
            id="register-email"
            label={t('email')}
            error={errors.email?.message}
            required
          >
            <Input
              {...register('email')}
              type="email"
              autoComplete="email"
              dir="ltr"
              placeholder={t('emailPlaceholder')}
              className="text-start"
            />
          </FormField>

          <div className="space-y-1.5">
            <Label htmlFor="register-password" className="inline-flex items-center gap-1">
              <span>{t('password')}</span>
              <span className="text-destructive" aria-hidden="true">*</span>
            </Label>
            <div className="relative">
              <Input
                {...register('password')}
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                dir="ltr"
                placeholder={t('passwordPlaceholder')}
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? 'register-password-error' : 'register-password-desc'}
                className="pe-10 text-start"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                aria-pressed={showPassword}
                className="absolute inset-y-0 end-0 inline-flex w-9 items-center justify-center rounded-e-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password ? (
              <p id="register-password-error" role="alert" className="text-xs font-medium leading-[1.4] text-destructive">
                {errors.password.message}
              </p>
            ) : (
              <p id="register-password-desc" className="text-xs leading-[1.4] text-muted-foreground">
                {t('validation.passwordStrength')}
              </p>
            )}
          </div>
        </section>

        {serverError && (
          <Alert tone="destructive" className="py-2.5">
            <p className="text-xs font-medium text-destructive">{serverError}</p>
          </Alert>
        )}

        <Button
          type="submit"
          size="lg"
          loading={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? t('creating') : t('register')}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        {t('hasAccount')}{' '}
        <Link
          href="/login"
          className="font-medium text-foreground underline underline-offset-4 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t('login')}
        </Link>
      </p>
    </div>
  )
}
