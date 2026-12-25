'use client'

import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { MessageCircle, Send } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useSendWhatsApp } from '@/lib/hooks/use-comms'
import { useFormatters } from '@/lib/hooks/use-formatters'

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  defaultPhone?: string
}

export function WhatsAppDialog({ open, onOpenChange, defaultPhone = '' }: Props) {
  const t = useTranslations('communication')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const { formatNumber } = useFormatters()

  const send = useSendWhatsApp()
  const [phone, setPhone] = useState(defaultPhone)
  const [message, setMessage] = useState('')
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    if (open) {
      setPhone(defaultPhone)
      setSubmitError('')
    }
  }, [open, defaultPhone])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!phone.trim() || !message.trim()) return
    setSubmitError('')
    try {
      await send.mutateAsync({ phone: phone.trim(), message: message.trim() })
      setPhone('')
      setMessage('')
      onOpenChange(false)
    } catch {
      setSubmitError(tErrors('saveFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-success" aria-hidden="true" />
            {t('sendWhatsapp')}
          </DialogTitle>
          <DialogDescription>{t('subtitle')}</DialogDescription>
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
          <div className="space-y-1.5">
            <label htmlFor="wa-phone" className="text-xs font-medium text-muted-foreground">
              {t('phone')} *
            </label>
            <input
              id="wa-phone"
              required
              dir="ltr"
              type="tel"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('phonePlaceholder')}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="wa-message" className="text-xs font-medium text-muted-foreground">
                {t('message')} *
              </label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {formatNumber(message.length)}
              </span>
            </div>
            <textarea
              id="wa-message"
              required
              rows={5}
              className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-start text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('messagePlaceholder')}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              loading={send.isPending}
              disabled={!phone.trim() || !message.trim()}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {send.isPending ? t('sending') : t('send')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
