/**
 * Canonical Deal Status contract for ABLAJ frontend.
 *
 * Source of truth (read-only backend contracts):
 *   - Prisma enum: apps/api/prisma/schema.prisma (`enum DealStatus`)
 *   - Zod schema:  apps/api/src/modules/deals/deals.schema.ts (`DEAL_STATUSES`)
 *   - Backend service: apps/api/src/modules/deals/deals.service.ts
 *
 * Canonical values (6):
 *   - DRAFT
 *   - RESERVED
 *   - CONTRACTED
 *   - PARTIALLY_PAID
 *   - COMPLETED
 *   - CANCELLED
 *
 * NOTE: DealStatus represents the operational/commercial lifecycle state of a Deal.
 * It is distinct from PipelineStage (12 sales process milestones) and ReservationStatus.
 * Do NOT merge or conflate these enums.
 */

export const DEAL_STATUSES = [
  'DRAFT',
  'RESERVED',
  'CONTRACTED',
  'PARTIALLY_PAID',
  'COMPLETED',
  'CANCELLED',
] as const

export type DealStatus = (typeof DEAL_STATUSES)[number]

export interface DealStatusMeta {
  key: DealStatus
  order: number
  label: string
  shortLabel: string
  labelAr: string
  badgeClass: string
  isTerminal: boolean
}

export const DEAL_STATUS_META: Record<DealStatus, DealStatusMeta> = {
  DRAFT: {
    key: 'DRAFT',
    order: 1,
    label: 'Draft',
    shortLabel: 'Draft',
    labelAr: 'مسودة',
    badgeClass: 'border-border bg-muted text-muted-foreground',
    isTerminal: false,
  },
  RESERVED: {
    key: 'RESERVED',
    order: 2,
    label: 'Reserved',
    shortLabel: 'Reserved',
    labelAr: 'محجوز',
    badgeClass: 'border-info/30 bg-info/10 text-info',
    isTerminal: false,
  },
  CONTRACTED: {
    key: 'CONTRACTED',
    order: 3,
    label: 'Contracted',
    shortLabel: 'Contracted',
    labelAr: 'تم التعاقد',
    badgeClass: 'border-primary/25 bg-primary/10 text-primary',
    isTerminal: false,
  },
  PARTIALLY_PAID: {
    key: 'PARTIALLY_PAID',
    order: 4,
    label: 'Partially Paid',
    shortLabel: 'Partial',
    labelAr: 'مدفوع جزئياً',
    badgeClass: 'border-warning/30 bg-warning/10 text-warning',
    isTerminal: false,
  },
  COMPLETED: {
    key: 'COMPLETED',
    order: 5,
    label: 'Completed',
    shortLabel: 'Done',
    labelAr: 'مكتمل',
    badgeClass: 'border-success/30 bg-success/10 text-success',
    isTerminal: true,
  },
  CANCELLED: {
    key: 'CANCELLED',
    order: 6,
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    labelAr: 'ملغي',
    badgeClass: 'border-destructive/30 bg-destructive/10 text-destructive',
    isTerminal: true,
  },
}

const STATUS_SET = new Set<string>(DEAL_STATUSES)

export function isDealStatus(value: string | null | undefined): value is DealStatus {
  return typeof value === 'string' && STATUS_SET.has(value)
}

export function getDealStatusMeta(status: string | null | undefined): DealStatusMeta | null {
  if (!isDealStatus(status)) return null
  return DEAL_STATUS_META[status]
}

export function getDealStatusLabel(
  status: string | null | undefined,
  locale: 'en' | 'ar' = 'en',
): string {
  if (!status) return '—'
  const meta = getDealStatusMeta(status)
  if (!meta) return status.replace(/_/g, ' ')
  return locale === 'ar' ? meta.labelAr : meta.label
}

export function getDealStatusBadgeClass(status: string | null | undefined): string {
  const meta = getDealStatusMeta(status)
  return meta?.badgeClass ?? 'border-border bg-muted text-muted-foreground'
}

export function getOrderedDealStatuses(includeTerminal = true): DealStatusMeta[] {
  return DEAL_STATUSES
    .map((key) => DEAL_STATUS_META[key])
    .filter((meta) => includeTerminal || !meta.isTerminal)
}

/**
 * Standard badge classes dictionary for backwards compatibility or fast lookup
 */
export const DEAL_STATUS_COLORS: Record<DealStatus, string> = {
  DRAFT: 'border-border bg-muted text-muted-foreground',
  RESERVED: 'border-info/30 bg-info/10 text-info',
  CONTRACTED: 'border-primary/25 bg-primary/10 text-primary',
  PARTIALLY_PAID: 'border-warning/30 bg-warning/10 text-warning',
  COMPLETED: 'border-success/30 bg-success/10 text-success',
  CANCELLED: 'border-destructive/30 bg-destructive/10 text-destructive',
}
