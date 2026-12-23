'use client'

import * as Toast from '@radix-ui/react-toast'
import { useLocale, useTranslations } from 'next-intl'
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'
import { getLocaleDirection } from '@/i18n/config'
import { useToastStore } from '@/stores/toast.store'
import { cn } from '@/lib/utils'

const ICONS = {
  success: <CheckCircle size={16} className="text-success" aria-hidden="true" />,
  error:   <AlertCircle size={16} className="text-destructive" aria-hidden="true" />,
  info:    <Info        size={16} className="text-info" aria-hidden="true" />,
}

export function Toaster() {
  const locale = useLocale()
  const tNotifications = useTranslations('notifications')
  const { toasts, dismiss } = useToastStore()
  const dir = getLocaleDirection(locale)

  return (
    <Toast.Provider swipeDirection={dir === 'rtl' ? 'left' : 'right'}>
      {toasts.map((t) => (
        <Toast.Root
          key={t.id}
          dir={dir}
          open
          onOpenChange={(open) => { if (!open) dismiss(t.id) }}
          duration={t.duration ?? 4000}
          className={cn(
            'flex w-80 max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border border-border bg-surface-elevated p-4 text-start shadow-lg',
            'data-[state=open]:animate-fade-in',
          )}
        >
          <div className="mt-0.5 shrink-0">{ICONS[t.type ?? 'info']}</div>
          <div className="min-w-0 flex-1">
            {t.title && (
              <Toast.Title className="text-sm font-medium text-foreground">{t.title}</Toast.Title>
            )}
            {t.description && (
              <Toast.Description className="mt-0.5 text-xs text-muted-foreground">
                {t.description}
              </Toast.Description>
            )}
          </div>
          <Toast.Close
            onClick={() => dismiss(t.id)}
            aria-label={tNotifications('closeNotification')}
            className="shrink-0 rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={14} aria-hidden="true" />
          </Toast.Close>
        </Toast.Root>
      ))}

      <Toast.Viewport className="fixed bottom-4 end-4 z-[9999] flex flex-col gap-2" />
    </Toast.Provider>
  )
}
