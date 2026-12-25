'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Info, CheckCircle2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import type { Locale } from '@/i18n/config'

interface CustomerAuthFormProps {
  locale: Locale
  mode: 'login' | 'register'
}

export function CustomerAuthForm({ locale, mode }: CustomerAuthFormProps) {
  const t = useTranslations('marketplace.auth')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [validated, setValidated] = useState(false)

  const isRegister = mode === 'register'

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    if (!validEmail || password.trim().length < 6 || (isRegister && !fullName.trim())) {
      setError(t('validationError'))
      return
    }
    setError('')
    setValidated(true)
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-14 sm:py-20">
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-1.5 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isRegister ? t('registerTitle') : t('loginTitle')}
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {isRegister ? t('registerSubtitle') : t('loginSubtitle')}
          </p>
        </div>

        <Alert tone="info" icon={<Info className="h-4 w-4 shrink-0 text-info mt-0.5" aria-hidden="true" />}>
          <span className="text-[11px] leading-relaxed">{t('previewNotice')}</span>
        </Alert>

        {validated ? (
          <div className="space-y-4 py-3 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-success" aria-hidden="true" />
            <Button asChild size="sm" className="w-full">
              <Link href={`/${locale}/account`} prefetch={false}>
                <span>{t('goToPortal')}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {isRegister && (
              <div className="space-y-1.5">
                <Label htmlFor="cust-fullname">{t('fullName')}</Label>
                <Input
                  id="cust-fullname"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="cust-email">{t('email')}</Label>
              <Input
                id="cust-email"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {isRegister && (
              <div className="space-y-1.5">
                <Label htmlFor="cust-phone">{t('phone')}</Label>
                <Input
                  id="cust-phone"
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="cust-password">{t('password')}</Label>
              <Input
                id="cust-password"
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full">
              {isRegister ? t('submitRegister') : t('submitLogin')}
            </Button>
          </form>
        )}

        <div className="space-y-2 border-t border-border pt-4 text-center text-xs text-muted-foreground">
          <p>
            {isRegister ? t('haveAccount') : t('noAccount')}{' '}
            <Link
              href={isRegister ? `/${locale}/login` : `/${locale}/register`}
              prefetch={false}
              className="font-semibold text-primary hover:underline"
            >
              {isRegister ? t('goLogin') : t('goRegister')}
            </Link>
          </p>
          <p>
            {t('staffNotice')}{' '}
            <Link href="/login" prefetch={false} className="font-medium text-foreground hover:text-primary underline underline-offset-4">
              {t('staffLoginLink')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
