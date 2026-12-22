/**
 * Canonical Pipeline Stage contract for ABLAJ frontend.
 *
 * Source of truth (read-only backend contracts):
 *   - Prisma enum: apps/api/prisma/schema.prisma (`enum PipelineStage`)
 *   - Zod schema:  apps/api/src/modules/deals/deals.schema.ts (`PIPELINE_STAGES`)
 *
 * NOTE: PipelineStage is distinct from DealStatus. Do NOT merge the two enums.
 */

export const PIPELINE_STAGES = [
  'NEW_LEAD',
  'CONTACTED',
  'QUALIFIED',
  'PROPERTY_MATCHING',
  'VIEWING_SCHEDULED',
  'VIEWING_COMPLETED',
  'OFFER',
  'NEGOTIATION',
  'RESERVATION',
  'CONTRACT',
  'CLOSED_WON',
  'CLOSED_LOST',
] as const

export type PipelineStage = (typeof PIPELINE_STAGES)[number]

export type PipelineStageGroup = 'discovery' | 'engagement' | 'closing' | 'outcome'

export interface PipelineStageMeta {
  key:        PipelineStage
  order:      number
  group:      PipelineStageGroup
  label:      string
  shortLabel: string
  labelAr:    string
  badgeClass: string
  isTerminal: boolean
}

export const PIPELINE_STAGE_META: Record<PipelineStage, PipelineStageMeta> = {
  NEW_LEAD: {
    key:        'NEW_LEAD',
    order:      1,
    group:      'discovery',
    label:      'New Lead',
    shortLabel: 'New',
    labelAr:    'عميل جديد',
    badgeClass: 'border-border bg-muted text-muted-foreground',
    isTerminal: false,
  },
  CONTACTED: {
    key:        'CONTACTED',
    order:      2,
    group:      'discovery',
    label:      'Contacted',
    shortLabel: 'Contacted',
    labelAr:    'تم التواصل',
    badgeClass: 'border-info/30 bg-info/10 text-info',
    isTerminal: false,
  },
  QUALIFIED: {
    key:        'QUALIFIED',
    order:      3,
    group:      'discovery',
    label:      'Qualified',
    shortLabel: 'Qualified',
    labelAr:    'مؤهل',
    badgeClass: 'border-accent/35 bg-accent/15 text-foreground dark:text-accent',
    isTerminal: false,
  },
  PROPERTY_MATCHING: {
    key:        'PROPERTY_MATCHING',
    order:      4,
    group:      'engagement',
    label:      'Property Matching',
    shortLabel: 'Matching',
    labelAr:    'مطابقة العقار',
    badgeClass: 'border-accent/45 bg-accent/20 text-foreground dark:text-accent',
    isTerminal: false,
  },
  VIEWING_SCHEDULED: {
    key:        'VIEWING_SCHEDULED',
    order:      5,
    group:      'engagement',
    label:      'Viewing Scheduled',
    shortLabel: 'Viewing Sched.',
    labelAr:    'معاينة مجدولة',
    badgeClass: 'border-warning/30 bg-warning/10 text-warning',
    isTerminal: false,
  },
  VIEWING_COMPLETED: {
    key:        'VIEWING_COMPLETED',
    order:      6,
    group:      'engagement',
    label:      'Viewing Completed',
    shortLabel: 'Viewing Done',
    labelAr:    'تمت المعاينة',
    badgeClass: 'border-warning/40 bg-warning/15 text-warning',
    isTerminal: false,
  },
  OFFER: {
    key:        'OFFER',
    order:      7,
    group:      'closing',
    label:      'Offer',
    shortLabel: 'Offer',
    labelAr:    'عرض سعر',
    badgeClass: 'border-secondary bg-secondary text-secondary-foreground',
    isTerminal: false,
  },
  NEGOTIATION: {
    key:        'NEGOTIATION',
    order:      8,
    group:      'closing',
    label:      'Negotiation',
    shortLabel: 'Negotiation',
    labelAr:    'تفاوض',
    badgeClass: 'border-secondary bg-secondary text-secondary-foreground',
    isTerminal: false,
  },
  RESERVATION: {
    key:        'RESERVATION',
    order:      9,
    group:      'closing',
    label:      'Reservation',
    shortLabel: 'Reserved',
    labelAr:    'حجز',
    badgeClass: 'border-info/40 bg-info/15 text-info',
    isTerminal: false,
  },
  CONTRACT: {
    key:        'CONTRACT',
    order:      10,
    group:      'closing',
    label:      'Contract',
    shortLabel: 'Contract',
    labelAr:    'عقد',
    badgeClass: 'border-primary/25 bg-primary/10 text-primary',
    isTerminal: false,
  },
  CLOSED_WON: {
    key:        'CLOSED_WON',
    order:      11,
    group:      'outcome',
    label:      'Closed Won',
    shortLabel: 'Won',
    labelAr:    'مغلق (ربح)',
    badgeClass: 'border-success/30 bg-success/10 text-success',
    isTerminal: true,
  },
  CLOSED_LOST: {
    key:        'CLOSED_LOST',
    order:      12,
    group:      'outcome',
    label:      'Closed Lost',
    shortLabel: 'Lost',
    labelAr:    'مغلق (خسارة)',
    badgeClass: 'border-destructive/30 bg-destructive/10 text-destructive',
    isTerminal: true,
  },
}

export const PIPELINE_STAGE_GROUP_LABELS: Record<PipelineStageGroup, { en: string; ar: string }> = {
  discovery:  { en: 'Discovery',  ar: 'الاستكشاف' },
  engagement: { en: 'Engagement', ar: 'التفاعل' },
  closing:    { en: 'Closing',    ar: 'الإغلاق' },
  outcome:    { en: 'Outcome',    ar: 'النتيجة' },
}

const STAGE_SET = new Set<string>(PIPELINE_STAGES)

export function isPipelineStage(value: string | null | undefined): value is PipelineStage {
  return typeof value === 'string' && STAGE_SET.has(value)
}

export function getPipelineStageMeta(stage: string | null | undefined): PipelineStageMeta | null {
  if (!isPipelineStage(stage)) return null
  return PIPELINE_STAGE_META[stage]
}

export function getPipelineStageLabel(
  stage: string | null | undefined,
  locale: 'en' | 'ar' = 'en',
): string {
  if (!stage) return '—'
  const meta = getPipelineStageMeta(stage)
  if (!meta) return stage.replace(/_/g, ' ')
  return locale === 'ar' ? meta.labelAr : meta.label
}

export function getPipelineStageBadgeClass(stage: string | null | undefined): string {
  const meta = getPipelineStageMeta(stage)
  return meta?.badgeClass ?? 'border-border bg-muted text-muted-foreground'
}

export function getOrderedPipelineStages(includeTerminal = true): PipelineStageMeta[] {
  return PIPELINE_STAGES
    .map((key) => PIPELINE_STAGE_META[key])
    .filter((meta) => includeTerminal || !meta.isTerminal)
}
