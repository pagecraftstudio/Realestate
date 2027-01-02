'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { BedDouble, Bath, Car, Eye, Calendar, Edit, Bookmark } from 'lucide-react'
import { useUnit } from '@/lib/hooks/use-units'
import { UnitStatusBadge } from '@/components/modules/units/unit-status-badge'
import { UnitFormDialog } from '@/components/modules/units/unit-form-dialog'
import { ViewingScheduleDialog } from '@/components/modules/viewings/viewing-schedule-dialog'
import { UnitPhotos } from '@/components/modules/units/unit-photos'
import { UnitPublishingPanel } from '@/components/modules/marketplace/unit-publishing-panel'
import { PageHeader } from '@/components/shared/page-header'
import { LoadErrorBanner } from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { ReserveDialog } from '@/components/modules/reservations/reserve-dialog'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'

const KNOWN_UNIT_TYPES = new Set([
  'APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE',
  'STUDIO', 'OFFICE', 'SHOP', 'WAREHOUSE', 'LAND_PLOT', 'OTHER',
])

const KNOWN_UNIT_FINISHINGS = new Set([
  'UNFINISHED', 'SEMI_FINISHED', 'FULLY_FINISHED', 'FURNISHED', 'SUPER_LUX',
])

export default function UnitDetailClient({ id }: { id: string }) {
  const t = useTranslations('units')
  const tViewings = useTranslations('viewings')
  const tCommon = useTranslations('common')
  const { formatDate, formatAmount, formatArea, formatNumber } = useFormatters()
  const { data: unit, isLoading, isError, refetch } = useUnit(id)
  const [viewingOpen, setViewingOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [reserveOpen, setReserveOpen] = useState(false)
  const tReservations = useTranslations('reservations')
  const { can } = useCan()

  if (isLoading) {
    return (
      <div className="max-w-4xl space-y-4">
        <div className="h-8 w-32 rounded bg-muted animate-pulse" />
        <div className="h-64 rounded-lg border border-border bg-muted animate-pulse" />
      </div>
    )
  }

  if (isError || !unit) {
    return (
      <div className="max-w-4xl space-y-4">
        <PageHeader
          title={t('detailTitle')}
          breadcrumbs={[
            { label: t('title'), href: '/units' },
            { label: t('detailTitle') },
          ]}
        />
        <LoadErrorBanner message={t('notFound')} onRetry={() => void refetch()} />
      </div>
    )
  }

  const unitTypeLabel = KNOWN_UNIT_TYPES.has(unit.unitType)
    ? t(`types.${unit.unitType}`)
    : unit.unitType.replace(/_/g, ' ')

  const finishingLabel = KNOWN_UNIT_FINISHINGS.has(unit.finishing)
    ? t(`finishings.${unit.finishing}`)
    : unit.finishing.replace(/_/g, ' ')

  const specs = [
    { key: 'type', label: t('type'), value: unitTypeLabel },
    { key: 'area', label: t('areaLabel'), value: unit.area ? formatArea(unit.area) : null },
    { key: 'builtUpArea', label: t('builtUpArea'), value: unit.builtUpArea ? formatArea(unit.builtUpArea) : null },
    { key: 'bedrooms', label: t('bedrooms'), value: unit.bedrooms != null ? formatNumber(unit.bedrooms) : null, icon: <BedDouble className="h-4 w-4" aria-hidden="true" /> },
    { key: 'bathrooms', label: t('bathrooms'), value: unit.bathrooms != null ? formatNumber(unit.bathrooms) : null, icon: <Bath className="h-4 w-4" aria-hidden="true" /> },
    { key: 'parking', label: t('parking'), value: unit.parking != null ? formatNumber(unit.parking) : null, icon: <Car className="h-4 w-4" aria-hidden="true" /> },
    { key: 'view', label: t('view'), value: unit.view },
    { key: 'finishing', label: t('finishing'), value: finishingLabel },
    { key: 'floor', label: t('floor'), value: unit.floor?.floorNumber != null ? t('floorLabel', { number: formatNumber(unit.floor.floorNumber) }) : null },
    { key: 'building', label: t('building'), value: unit.building?.name ?? null },
    { key: 'deliveryDate', label: t('deliveryDate'), value: unit.deliveryDate ? formatDate(unit.deliveryDate, { month: 'long', year: 'numeric' }) : null },
  ].filter((s) => s.value != null)

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title={t('unitTitle', { number: unit.unitNumber })}
        meta={<UnitStatusBadge status={unit.status} />}
        breadcrumbs={[
          { label: t('title'), href: '/units' },
          { label: t('unitTitle', { number: unit.unitNumber }) },
        ]}
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>
              <Edit className="h-4 w-4" aria-hidden="true" />
              {tCommon('edit')}
            </Button>
            {unit.status === 'AVAILABLE' && (
              <Button type="button" onClick={() => setViewingOpen(true)}>
                <Calendar className="h-4 w-4" aria-hidden="true" />
                {tViewings('schedule')}
              </Button>
            )}
            {(unit.status === 'AVAILABLE' || unit.status === 'ON_HOLD') && can('reservations', 'create') && (
              <Button type="button" onClick={() => setReserveOpen(true)}>
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                {tReservations('reserve')}
              </Button>
            )}
          </>
        }
      />

      {/* Details card */}
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            {unit.project && (
              <Link href={`/projects/${unit.project.id}`} className="text-sm font-medium text-primary hover:underline">
                {unit.project.name}
              </Link>
            )}
          </div>
          <div className="text-end tabular-nums">
            <p className="text-2xl font-semibold text-foreground">{formatAmount(unit.price)}</p>
            {unit.pricePerMeter && (
              <p className="text-xs text-muted-foreground">
                {t('pricePerSqm', { amount: formatAmount(unit.pricePerMeter) })}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {specs.map((s) => (
            <div key={s.key} className="space-y-0.5">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="flex items-center gap-1.5 text-sm font-medium text-foreground tabular-nums">
                {s.icon}
                {s.value}
              </p>
            </div>
          ))}
        </div>

        {unit.notes && (
          <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground leading-relaxed">
            {unit.notes}
          </p>
        )}

        {unit.deal && (
          <div className="mt-5 border-t border-border pt-4">
            <Button asChild variant="outline">
              <Link href={`/deals/${unit.deal.id}`}>
                <Eye className="h-4 w-4" aria-hidden="true" />
                {t('viewDeal', { number: unit.deal.dealNumber })}
              </Link>
            </Button>
          </div>
        )}
      </div>

      {/* Reservation info */}
      {unit.reservation && unit.reservation.status === 'ACTIVE' && (
        <div className="rounded-lg border border-info/30 bg-info/10 p-4">
          <p className="text-sm font-medium text-info">{t('reservedBanner')}</p>
          {unit.reservation.expiresAt && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t('reservationExpires', { date: formatDate(unit.reservation.expiresAt) })}
            </p>
          )}
          <Link href="/reservations" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-info hover:underline">
            {t('viewReservation')} <span className="inline-block rtl:rotate-180">→</span>
          </Link>
        </div>
      )}

      <UnitPhotos unitId={unit.id} urls={unit.imageUrls ?? []} canEdit={can('units', 'update')} />

      {/* Organization Marketplace Publishing Panel (Opt-In + Hybrid Moderation) */}
      <UnitPublishingPanel unit={unit} />

      <ViewingScheduleDialog
        open={viewingOpen}
        onClose={() => setViewingOpen(false)}
        prefillUnitId={unit.id}
      />
      <UnitFormDialog open={editOpen} onOpenChange={setEditOpen} unit={unit} />

      <ReserveDialog unitId={unit.id} open={reserveOpen} onOpenChange={setReserveOpen} />
    </div>
  )
}
