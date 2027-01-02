'use client'

import { useTranslations } from 'next-intl'
import {
  BedDouble,
  Bath,
  Maximize2,
  MapPin,
  Building2,
  X,
} from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { useMarketplaceParticipation } from '@/lib/hooks/use-marketplace-publishing'
import type { Unit } from '@/lib/types-20b'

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

  const area = Number(unit.builtUpArea ?? unit.area ?? 0)
  const image = coverImageUrl || unit.imageUrls?.[0]
  const project = (unit as { project?: { name: string } }).project?.name
  const specs = [
    { icon: BedDouble, label: tUnits('bedrooms'), value: unit.bedrooms ? formatNumber(unit.bedrooms) : null },
    { icon: Bath, label: tUnits('bathrooms'), value: unit.bathrooms ? formatNumber(unit.bathrooms) : null },
    { icon: Maximize2, label: tUnits('areaLabel'), value: area ? formatArea(area) : null },
  ].filter((s) => s.value)

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl focus:outline-none">
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-6 py-3.5">
            <Dialog.Title className="text-sm font-semibold text-foreground">{t('openPreview')}</Dialog.Title>
            <Dialog.Close className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={tCommon('cancel')}>
              <X className="h-4 w-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="bg-primary/5 px-6 py-2.5 text-xs text-muted-foreground">
            {t('previewDisclaimer')}
          </Dialog.Description>
          <div className="space-y-5 p-6">
            {image && <img src={image} alt="" className="aspect-[16/9] w-full rounded-xl border border-border object-cover" />}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-xl font-bold text-foreground">
                  {unit.unitType ? tUnits(`types.${unit.unitType}`) : ''} {unit.unitNumber}
                </h3>
                {project && <p className="mt-1 text-sm text-muted-foreground">{project}</p>}
              </div>
              <p className="text-2xl font-bold tabular-nums text-primary">{formatAmount(Number(unit.price ?? 0))}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-border bg-muted/20 p-4">
              {specs.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <span className="text-xs text-muted-foreground">{label}</span>
                    <p className="text-sm font-semibold text-foreground">{value}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 p-4 text-sm font-bold text-foreground">
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
              {profile.displayName}
            </p>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
