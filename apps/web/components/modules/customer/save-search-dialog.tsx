'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { BookmarkPlus, CheckCircle2, X } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { useCustomerSavedSearches } from '@/lib/hooks/use-customer'
import { Button } from '@/components/ui/button'

export interface SaveSearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentCriteria?: {
    propertyType?: string
    city?: string
    priceMax?: number
    bedrooms?: number
  }
}

export function SaveSearchDialog({
  open,
  onOpenChange,
  currentCriteria,
}: SaveSearchDialogProps) {
  const t = useTranslations('customerPortal.searches')
  const tCommon = useTranslations('common')
  const { createSearch } = useCustomerSavedSearches()

  const [name, setName] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    await createSearch({
      name: name.trim(),
      ...currentCriteria,
    })
    setLoading(false)
    setSuccess(true)
    setTimeout(() => {
      setSuccess(false)
      setName('')
      onOpenChange(false)
    }, 1500)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-2xl focus:outline-none">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <BookmarkPlus className="h-4 w-4 text-primary" />
              <Dialog.Title className="text-sm font-semibold text-foreground">
                {t('create')}
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {success ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-8 w-8 text-success animate-bounce" />
              <p className="text-sm font-semibold text-foreground">Saved Successfully!</p>
              <p className="text-xs text-muted-foreground">
                You will receive alerts when new units match this search.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Search Alert Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dubai Marina 2BR Apartments"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              {currentCriteria && (
                <div className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground space-y-1">
                  <p className="font-semibold text-foreground">{t('criteria')}:</p>
                  {currentCriteria.city && <p>• City: {currentCriteria.city}</p>}
                  {currentCriteria.propertyType && <p>• Type: {currentCriteria.propertyType}</p>}
                  {currentCriteria.bedrooms && <p>• Bedrooms: {currentCriteria.bedrooms}+</p>}
                  {currentCriteria.priceMax && <p>• Max Price: {currentCriteria.priceMax.toLocaleString()} AED</p>}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                >
                  {tCommon('cancel')}
                </Button>
                <Button type="submit" size="sm" loading={loading} disabled={!name.trim()}>
                  Save Search
                </Button>
              </div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
