'use client'

import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { Unit, Floor, UnitStatus } from '@/lib/types-20b'

const CELL_COLORS: Record<UnitStatus, string> = {
  AVAILABLE:   'bg-success text-success-foreground hover:opacity-90 cursor-pointer',
  ON_HOLD:     'bg-warning text-warning-foreground hover:opacity-90 cursor-pointer',
  RESERVED:    'bg-info text-info-foreground hover:opacity-90 cursor-pointer',
  CONTRACTED:  'bg-primary text-primary-foreground hover:opacity-90 cursor-pointer',
  SOLD:        'bg-muted-foreground/45 text-background cursor-default',
  RENTED:      'bg-accent/20 text-foreground border border-accent/40 hover:bg-accent/30 cursor-pointer',
  UNAVAILABLE: 'bg-destructive/80 text-destructive-foreground cursor-default',
}

const LEGEND_SWATCHES: Record<UnitStatus, string> = {
  AVAILABLE:   'bg-success',
  ON_HOLD:     'bg-warning',
  RESERVED:    'bg-info',
  CONTRACTED:  'bg-primary',
  SOLD:        'bg-muted-foreground/45',
  RENTED:      'bg-accent',
  UNAVAILABLE: 'bg-destructive/80',
}

const KNOWN_UNIT_TYPES = new Set([
  'APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE',
  'STUDIO', 'OFFICE', 'SHOP', 'WAREHOUSE', 'LAND_PLOT', 'OTHER',
])

interface Props {
  floors: Floor[]
  onUnitClick?: (unit: Unit) => void
}

export function UnitHeatmap({ floors, onUnitClick }: Props) {
  const tUnits = useTranslations('units')
  const { formatAmount, formatNumber } = useFormatters()
  const sorted = [...floors].sort((a, b) => b.floorNumber - a.floorNumber)

  return (
    <div className="overflow-x-auto">
      <div className="mb-4 flex flex-wrap gap-3 text-xs" role="list" aria-label={tUnits('status')}>
        {(Object.keys(CELL_COLORS) as UnitStatus[]).map((status) => (
          <div key={status} role="listitem" className="flex items-center gap-1.5">
            <span className={cn('h-3 w-3 rounded-sm', LEGEND_SWATCHES[status])} aria-hidden="true" />
            <span className="text-muted-foreground">{tUnits(`statuses.${status}`)}</span>
          </div>
        ))}
      </div>

      <table className="border-separate border-spacing-1">
        <tbody>
          {sorted.map((floor) => (
            <tr key={floor.id}>
              <th
                scope="row"
                className="w-16 whitespace-nowrap pe-2 text-end text-xs font-normal text-muted-foreground tabular-nums"
              >
                {floor.label ?? tUnits('floorLabel', { number: formatNumber(floor.floorNumber) })}
              </th>
              {(floor.units ?? []).map((unit) => {
                const typeLabel = KNOWN_UNIT_TYPES.has(unit.unitType)
                  ? tUnits(`types.${unit.unitType}`)
                  : unit.unitType.replace(/_/g, ' ')
                const statusLabel = tUnits(`statuses.${unit.status}`)
                return (
                  <td key={unit.id}>
                    <button
                      type="button"
                      onClick={() => onUnitClick?.(unit)}
                      title={`${unit.unitNumber} · ${typeLabel} · ${statusLabel} · ${formatAmount(unit.price)}`}
                      aria-label={`${unit.unitNumber} ${typeLabel} ${statusLabel}`}
                      className={cn(
                        'h-8 min-w-[2.75rem] rounded-sm px-1.5 text-[11px] font-medium transition-opacity tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        CELL_COLORS[unit.status],
                      )}
                    >
                      {unit.unitNumber}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
