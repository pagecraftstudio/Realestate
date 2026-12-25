'use client'

import { useTranslations } from 'next-intl'
import {
  BedDouble,
  Bath,
  Maximize2,
  MapPin,
  ShieldCheck,
  Building2,
  CheckCircle2,
  Phone,
  Mail,
  X,
} from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { useMarketplaceParticipation } from '@/lib/hooks/use-marketplace-publishing'
import { Button } from '@/components/ui/button'
import type { Unit } from '@/lib/types-20b'
import { cn } from '@/lib/utils'

export interface PublicUnitPreviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  unit: Partial<Unit>
  coverImageUrl?: string
}

export function PublicUnitPreviewDialog({
  open,
  onOpenChange,
  unit,
  coverImageUrl,
}: PublicUnitPreviewDialogProps) {
  const t = useTranslations('publishing')
  const tUnits = useTranslations('units')
  const tCommon = useTranslations('common')
  const { formatAmount, formatArea, formatNumber } = useFormatters()
  const { profile } = useMarketplaceParticipation()

  const priceNum =
    typeof unit.price === 'string' ? parseFloat(unit.price) : Number(unit.price ?? 0)
  const areaNum =
    typeof unit.builtUpArea === 'string'
      ? parseFloat(unit.builtUpArea)
      : typeof unit.area === 'string'
        ? parseFloat(unit.area)
        : Number(unit.builtUpArea ?? unit.area ?? 0)

  const imageSrc =
    coverImageUrl ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80'

  const projectName =
    (unit as Record<string, unknown>)?.project
      ? ((unit as Record<string, unknown>).project as { name: string }).name
      : 'Marina Bay Tower'

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card p-0 shadow-2xl focus:outline-none">
          {/* Header banner */}
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-6 py-3.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                {t('openPreview')}
              </span>
              <span className="text-xs text-muted-foreground">
                Public Marketplace View
              </span>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={tCommon('cancel')}
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {/* Disclaimer */}
          <div className="bg-primary/5 px-6 py-2.5 text-xs text-muted-foreground">
            {t('previewDisclaimer')}
          </div>

          <div className="p-6 space-y-6">
            {/* Visual Media Hero */}
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageSrc}
                alt={unit.unitNumber ? `Unit ${unit.unitNumber}` : 'Listing Preview'}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-md bg-card/90 px-3 py-1 text-xs font-medium backdrop-blur-md">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                <span>Verified by MALAKY Studio</span>
              </div>
            </div>

            {/* Title & Price Row */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between border-b border-border pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-foreground">
                    {unit.unitType ? tUnits(`types.${unit.unitType}`) : 'Apartment'}{' '}
                    {unit.unitNumber}
                  </h3>
                </div>
                <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{projectName}</span>
                  <span>•</span>
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Dubai Marina, UAE</span>
                </div>
              </div>

              <div className="text-start sm:text-end">
                <span className="text-xs font-medium text-muted-foreground">
                  Offering Price
                </span>
                <p className="text-2xl font-bold text-primary tabular-nums">
                  {formatAmount(priceNum)} <span className="text-sm font-semibold">AED</span>
                </p>
              </div>
            </div>

            {/* Specs Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-xl border border-border bg-muted/20 p-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-card border border-border text-primary">
                  <BedDouble className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">{tUnits('bedrooms')}</span>
                  <p className="text-sm font-semibold text-foreground">
                    {formatNumber(unit.bedrooms ?? 2)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-card border border-border text-primary">
                  <Bath className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">{tUnits('bathrooms')}</span>
                  <p className="text-sm font-semibold text-foreground">
                    {formatNumber(unit.bathrooms ?? 2)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-card border border-border text-primary">
                  <Maximize2 className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">{tUnits('areaLabel')}</span>
                  <p className="text-sm font-semibold text-foreground">
                    {formatArea(areaNum || 145)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-card border border-border text-primary">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">{tUnits('finishing')}</span>
                  <p className="text-sm font-semibold text-foreground truncate">
                    {unit.finishing ? tUnits(`finishings.${unit.finishing}`) : 'Fully Finished'}
                  </p>
                </div>
              </div>
            </div>

            {/* Developer Trust Card */}
            <div className="rounded-xl border border-border bg-muted/40 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                    {profile.displayName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-foreground">
                        {profile.displayName}
                      </span>
                      <ShieldCheck className="h-4 w-4 text-primary" />
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Verified Developer Partner
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" className="gap-1.5 text-xs">
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </Button>
                  <Button size="sm" className="gap-1.5 text-xs">
                    <Mail className="h-3.5 w-3.5" />
                    Inquire
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
