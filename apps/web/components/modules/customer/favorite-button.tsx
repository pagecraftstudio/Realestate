'use client'

import { useTranslations } from 'next-intl'
import { Heart } from 'lucide-react'
import { useCustomerFavorites } from '@/lib/hooks/use-customer'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { SavedFavoriteProperty } from '@/lib/types-customer'

export interface FavoriteButtonProps {
  property: Omit<SavedFavoriteProperty, 'id' | 'savedAt'>
  className?: string
  variant?: 'icon' | 'badge'
}

export function FavoriteButton({
  property,
  className,
  variant = 'icon',
}: FavoriteButtonProps) {
  const t = useTranslations('customerPortal.favorites')
  const { isFavorite, toggleFavorite, isPending } = useCustomerFavorites()

  const active = isFavorite(property.unitId)

  async function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    await toggleFavorite({
      ...property,
      id: `fav-${property.unitId ?? Date.now()}`,
      savedAt: new Date().toISOString(),
    })
  }

  if (variant === 'badge') {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending}
        onClick={handleClick}
        className={cn(
          'gap-2 text-xs transition-colors',
          active && 'border-destructive/40 bg-destructive/10 text-destructive',
          className,
        )}
      >
        <Heart
          className={cn('h-3.5 w-3.5 transition-colors', active && 'fill-current text-destructive')}
        />
        <span>{active ? t('remove') : t('add')}</span>
      </Button>
    )
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleClick}
      title={active ? t('remove') : t('add')}
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/90 shadow-md backdrop-blur-md transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active ? 'border-destructive/30 bg-destructive/10 text-destructive' : 'text-foreground hover:bg-muted',
        className,
      )}
    >
      <Heart
        className={cn('h-4 w-4 transition-colors', active && 'fill-current text-destructive')}
        aria-hidden="true"
      />
      <span className="sr-only">{active ? t('remove') : t('add')}</span>
    </button>
  )
}
