'use client'

import { Suspense, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff } from 'lucide-react'
import { login } from '@/lib/auth'
import { isDemoSessionEnabled } from '@/lib/demo-mode'
import { useAuthStore } from '@/stores/auth.store'
import { getErrorMessage } from '@/lib/api'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type FormData = {
  email: string
  password: string
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const setUser = useAuthStore((s) => s.setUser)
  const t = useTranslations('auth')

  const [serverError, setServerError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const schema = useMemo(
    () =>
      z.object({
        email: z.string().email(t('validation.invalidEmail')),
        password: z.string().min(1, t('validation.passwordRequired')),
      }),
    [t],
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: isDemoSessionEnabled ? 'admin@demo-prestige.com' : '',
      password: isDemoSessionEnabled ? 'Demo@1234' : '',
    },
  })

  async function onSubmit(data: FormData) {
    setServerError(null)
    try {
      const res = await login(data)
      setUser(res)
      const from = searchParams.get('from') ?? '/dashboard'
      router.push(from)
    } catch (err) {
      setServerError(getErrorMessage(err))
    }
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-1.5">
        <h1 className="text-balance text-[24px] font-semibold leading-tight tracking-tight text-foreground">
          {t('welcomeBack')}
        </h1>
        <p className="typo-body-secondary">{t('signInSubtitle')}</p>
      </div>

      {isDemoSessionEnabled && (
        <Alert tone="info" className="mb-6 py-2.5">
          <p className="text-xs leading-relaxed">{t('demoNotice')}</p>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField
          id="login-email"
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
          <Label htmlFor="login-password" className="inline-flex items-center gap-1">
            <span>{t('password')}</span>
            <span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <div className="relative">
            <Input
              {...register('password')}
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              dir="ltr"
              placeholder={t('passwordPlaceholder')}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'login-password-error' : 'login-password-desc'}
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
            <p id="login-password-error" role="alert" className="text-xs font-medium leading-[1.4] text-destructive">
              {errors.password.message}
            </p>
          ) : (
            <p id="login-password-desc" className="text-xs leading-[1.4] text-muted-foreground">
              {t('forgotPasswordNote')}
            </p>
          )}
        </div>

        {serverError && (
          <Alert tone="destructive" className="py-2.5">
            <p className="text-xs font-medium text-destructive">{serverError}</p>
          </Alert>
        )}

        <Button
          type="submit"
          size="lg"
          loading={isSubmitting}
          className="mt-2 w-full"
        >
          {isSubmitting ? t('signingIn') : t('login')}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        {t('noAccount')}{' '}
        <Link
          href="/register"
          className="font-medium text-foreground underline underline-offset-4 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t('createOne')}
        </Link>
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-[440px] rounded-xl border border-border bg-surface p-8" />}>
      <LoginForm />
    </Suspense>
  )
}
