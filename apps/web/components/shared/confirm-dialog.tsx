'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { useLocale, useTranslations } from 'next-intl'
import { getLocaleDirection } from '@/i18n/config'
import { cn } from '@/lib/utils'

interface Props {
  open:          boolean
  // Support both patterns: onOpenChange (radix style) or onCancel (explicit)
  onOpenChange?: (v: boolean) => void
  onCancel?:     () => void
  title:         string
  description?:  string
  confirmLabel?: string
  cancelLabel?:  string
  danger?:       boolean
  variant?:      'default' | 'destructive' // alias for danger
  onConfirm:     (() => void) | (() => Promise<void>)
  loading?:      boolean
}

export function ConfirmDialog({
  open,
  onOpenChange,
  onCancel,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger = false,
  variant,
  onConfirm,
  loading,
}: Props) {
  const locale = useLocale()
  const t = useTranslations('dialogs')
  const dir = getLocaleDirection(locale)
  const isDanger = danger || variant === 'destructive'

  function handleClose() {
    if (onCancel) onCancel()
    else if (onOpenChange) onOpenChange(false)
  }

  const resolvedConfirm = confirmLabel ?? t('confirmDefault')
  const resolvedCancel = cancelLabel ?? t('cancelDefault')

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange ?? (() => handleClose())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-brand-indigo/55 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <Dialog.Content
          dir={dir}
          aria-describedby={description ? undefined : undefined}
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 text-start text-foreground shadow-xl focus:outline-none"
        >
          <Dialog.Title className="text-base font-semibold text-foreground">{title}</Dialog.Title>
          {description && (
            <Dialog.Description className="mt-2 text-sm text-muted-foreground">
              {description}
            </Dialog.Description>
          )}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {resolvedCancel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={cn(
                'rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60',
                isDanger
                  ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90',
              )}
            >
              {loading ? t('processing') : resolvedConfirm}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
