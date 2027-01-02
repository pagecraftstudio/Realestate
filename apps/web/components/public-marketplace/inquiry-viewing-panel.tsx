'use client'

import { useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { MessageSquare, Calendar, CheckCircle2, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

interface InquiryViewingPanelProps {
  subjectTitle: string
  listingId?: string
}

export function InquiryViewingPanel({ subjectTitle, listingId }: InquiryViewingPanelProps) {
  const t = useTranslations('marketplace.inquiry')
  const [tab, setTab] = useState<'inquiry' | 'viewing'>('inquiry')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [preferredDate, setPreferredDate] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [website, setWebsite] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const validEmail = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    if (name.trim().length < 2 || !validEmail || !/^\+?[\d\s()-]{8,}$/.test(phone.trim()) || message.trim().length < 5) {
      setError(t('validationError'))
      return
    }
    setError('')
    if (listingId) {
      setSending(true)
      const res = await fetch(`/api/v1/marketplace/public/${listingId}/inquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email: email.trim(), message, website, preferredDate: tab === 'viewing' ? preferredDate : '' }),
      }).catch(() => null)
      setSending(false)
      if (!res?.ok) { setError(t('sendError')); return }
    }
    setSubmitted(true)
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-sm">
      <div
        role="tablist"
        aria-label={subjectTitle}
        className="grid grid-cols-2 rounded-lg bg-muted p-1 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'inquiry'}
          onClick={() => {
            setTab('inquiry')
            setSubmitted(false)
            setError('')
          }}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            tab === 'inquiry' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('tabInquiry')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'viewing'}
          onClick={() => {
            setTab('viewing')
            setSubmitted(false)
            setError('')
          }}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            tab === 'viewing' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('tabViewing')}</span>
        </button>
      </div>

      {submitted ? (
        <div className="space-y-3 py-4 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-success" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">{t('submittedTitle')}</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">{t('submittedBody')}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSubmitted(false)
              setMessage('')
            }}
          >
            {tab === 'inquiry' ? t('tabInquiry') : t('tabViewing')}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="mkt-inq-name">{t('name')}</Label>
            <Input
              id="mkt-inq-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="mkt-inq-email">{t('email')}</Label>
            <Input
              id="mkt-inq-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="mkt-inq-phone">{t('phone')}</Label>
            <Input
              id="mkt-inq-phone"
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          {tab === 'viewing' && (
            <div className="space-y-1">
              <Label htmlFor="mkt-inq-date">{t('preferredDate')}</Label>
              <Input
                id="mkt-inq-date"
                type="date"
                dir="ltr"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
              />
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="mkt-inq-msg">{t('message')}</Label>
            <Textarea
              id="mkt-inq-msg"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('messagePlaceholder')}
              required
            />
          </div>

          <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

          {error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" size="sm" disabled={sending}>
            {tab === 'inquiry' ? t('submitInquiry') : t('submitViewing')}
          </Button>

          {!listingId && (
            <Alert tone="info" icon={<Info className="h-3.5 w-3.5 shrink-0 text-info mt-0.5" aria-hidden="true" />}>
              <span className="text-[11px] leading-relaxed">{t('previewNotice')}</span>
            </Alert>
          )}
        </form>
      )}
    </div>
  )
}
