'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { api, getErrorMessage } from '@/lib/api'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'

export default function AcceptInvitePage() {
  const router = useRouter()
  const t = useTranslations('auth')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    // Supabase appends the invite session to the URL fragment.
    const token = new URLSearchParams(window.location.hash.slice(1)).get('access_token')
    if (!token) return setError(t('invite.invalidLink'))
    if (password.length < 8) return setError(t('invite.passwordHint'))
    setBusy(true)
    try {
      await api.post('/api/v1/auth/accept-invite', { password }, { headers: { Authorization: `Bearer ${token}` } })
      router.push('/login')
    } catch (err) {
      setError(getErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-1.5">
        <h1 className="text-balance text-[24px] font-semibold leading-tight tracking-tight text-foreground">
          {t('invite.title')}
        </h1>
        <p className="typo-body-secondary">{t('invite.subtitle')}</p>
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField id="invite-password" label={t('password')} description={t('invite.passwordHint')} required>
          <Input
            type="password"
            autoComplete="new-password"
            dir="ltr"
            className="text-start"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
        {error && (
          <Alert tone="destructive" className="py-2.5">
            <p className="text-xs font-medium text-destructive">{error}</p>
          </Alert>
        )}
        <Button type="submit" size="lg" loading={busy} className="w-full">
          {t('invite.submit')}
        </Button>
      </form>
    </div>
  )
}
