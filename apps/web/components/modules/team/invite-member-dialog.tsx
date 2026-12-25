'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useInviteMember, type UserRole } from '@/lib/hooks/use-team'

const ROLES: UserRole[] = [
  'COMPANY_ADMIN', 'SALES_MANAGER', 'SALES_AGENT',
  'MARKETING_MANAGER', 'ACCOUNTANT', 'PROPERTY_MANAGER', 'VIEWER',
]

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
}

export function InviteMemberDialog({ open, onOpenChange }: Props) {
  const t = useTranslations('team')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const invite = useInviteMember()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<UserRole>('SALES_AGENT')
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [submitError, setSubmitError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setSubmitError('')
    try {
      await invite.mutateAsync({
        email: email.trim(),
        role,
        firstName: first || undefined,
        lastName: last || undefined,
      })
      setEmail('')
      setRole('SALES_AGENT')
      setFirst('')
      setLast('')
      onOpenChange(false)
    } catch {
      setSubmitError(tErrors('saveFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('inviteTitle')}</DialogTitle>
        </DialogHeader>

        {submitError && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="inv-first" className="text-xs font-medium text-muted-foreground">
                {t('firstName')}
              </label>
              <input
                id="inv-first"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={first}
                onChange={(e) => setFirst(e.target.value)}
                placeholder={t('firstNamePlaceholder')}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="inv-last" className="text-xs font-medium text-muted-foreground">
                {t('lastName')}
              </label>
              <input
                id="inv-last"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={last}
                onChange={(e) => setLast(e.target.value)}
                placeholder={t('lastNamePlaceholder')}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="inv-email" className="text-xs font-medium text-muted-foreground">
              {t('email')} *
            </label>
            <input
              id="inv-email"
              required
              type="email"
              dir="ltr"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('emailPlaceholder')}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="inv-role" className="text-xs font-medium text-muted-foreground">
              {t('role')} *
            </label>
            <select
              id="inv-role"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{t(`inviteRoles.${r}`)}</option>
              ))}
            </select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" loading={invite.isPending} disabled={!email.trim()}>
              {invite.isPending ? t('inviting') : t('sendInvite')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
