import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import {
  getIntlMessageFallback,
  getLocaleDirection,
  handleIntlError,
} from '@/i18n/config'
import {
  PIPELINE_STAGES,
  getOrderedPipelineStages,
  getPipelineStageLabel,
} from '@/lib/contracts/pipeline-stages'
import { formatAmount, formatMoney } from '@/lib/currency'
import { getVisibleNavGroups } from '@/lib/navigation'
import { can } from '@/lib/rbac'
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatRelative,
  formatTime,
} from '@/lib/utils'

const enMessages = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../i18n/en.json'), 'utf8'),
) as Record<string, unknown>

const arMessages = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../i18n/ar.json'), 'utf8'),
) as Record<string, unknown>

function collectLeaves(obj: unknown, prefix = '', out: Record<string, string> = {}) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const full = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      collectLeaves(v, full, out)
    } else {
      out[full] = String(v)
    }
  }
  return out
}

function extractPlaceholders(text: string): string[] {
  return [...text.matchAll(/\{([a-zA-Z0-9_]+)(?:[,}])/g)].map((m) => m[1]).sort()
}

describe('CRM Phase 3.2B dictionary parity & enum coverage', () => {
  it.each([
    'leads',
    'customers',
    'pipeline',
    'viewings',
    'tasks',
    'calendar',
    'communication',
  ] as const)(
    'maintains exact key, non-empty value, and placeholder parity for %s namespace',
    (ns) => {
      const enLeaves = collectLeaves(enMessages[ns])
      const arLeaves = collectLeaves(arMessages[ns])

      expect(Object.keys(enLeaves).length).toBeGreaterThan(0)
      expect(Object.keys(enLeaves).sort()).toEqual(Object.keys(arLeaves).sort())

      for (const [key, enVal] of Object.entries(enLeaves)) {
        const arVal = arLeaves[key]
        expect(enVal.trim().length, `Empty en.${ns}.${key}`).toBeGreaterThan(0)
        expect(arVal?.trim().length ?? 0, `Empty ar.${ns}.${key}`).toBeGreaterThan(0)
        expect(
          extractPlaceholders(enVal),
          `Placeholder mismatch at ${ns}.${key}`,
        ).toEqual(extractPlaceholders(arVal ?? ''))
      }
    },
  )

  it('resolves all CRM enum dictionaries in English and Arabic without fallback', () => {
    const tEn = createTranslator({
      locale: 'en',
      messages: enMessages as never,
      onError: handleIntlError,
      getMessageFallback: getIntlMessageFallback,
    })
    const tAr = createTranslator({
      locale: 'ar',
      messages: arMessages as never,
      onError: handleIntlError,
      getMessageFallback: getIntlMessageFallback,
    })

    const leadStatuses = [
      'NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'VIEWING_SCHEDULED',
      'VIEWING_COMPLETED', 'NEGOTIATION', 'RESERVED', 'WON', 'LOST',
    ]
    const leadTemps = ['HOT', 'WARM', 'COLD']
    const leadSources = [
      'WEBSITE', 'FACEBOOK', 'INSTAGRAM', 'WHATSAPP', 'GOOGLE_ADS',
      'PROPERTY_PORTAL', 'REFERRAL', 'PHONE', 'WALK_IN', 'MANUAL', 'IMPORT', 'OTHER',
    ]
    const propertyTypes = ['RESIDENTIAL', 'COMMERCIAL', 'ADMINISTRATIVE', 'RETAIL', 'LAND', 'OTHER']
    const purposes = ['OWN_USE', 'INVESTMENT', 'RENTAL', 'RESALE', 'UNDECIDED']
    const financing = ['CASH', 'MORTGAGE', 'INSTALLMENT', 'UNDECIDED']
    const activities = [
      'CALL_LOGGED', 'WHATSAPP_SENT', 'EMAIL_SENT', 'NOTE_ADDED', 'ASSIGNED',
      'VIEWING_SCHEDULED', 'STATUS_CHANGED', 'CREATED', 'MEETING_LOGGED',
      'OFFER_CREATED', 'ARCHIVED', 'UNIT_SAVED', 'CUSTOM',
    ]

    for (const s of leadStatuses) {
      expect(tEn(`leads.statuses.${s}` as never)).not.toBe('—')
      expect(tAr(`leads.statuses.${s}` as never)).not.toBe('—')
    }
    for (const temp of leadTemps) {
      expect(tEn(`leads.temperatures.${temp}` as never)).not.toBe('—')
      expect(tAr(`leads.temperatures.${temp}` as never)).not.toBe('—')
    }
    for (const src of leadSources) {
      expect(tEn(`leads.sources.${src}` as never)).not.toBe('—')
      expect(tAr(`leads.sources.${src}` as never)).not.toBe('—')
    }
    for (const pt of propertyTypes) {
      expect(tEn(`leads.propertyTypes.${pt}` as never)).not.toBe('—')
      expect(tAr(`leads.propertyTypes.${pt}` as never)).not.toBe('—')
    }
    for (const p of purposes) {
      expect(tEn(`leads.purposes.${p}` as never)).not.toBe('—')
      expect(tAr(`leads.purposes.${p}` as never)).not.toBe('—')
    }
    for (const f of financing) {
      expect(tEn(`leads.financingOptions.${f}` as never)).not.toBe('—')
      expect(tAr(`leads.financingOptions.${f}` as never)).not.toBe('—')
    }
    for (const act of activities) {
      expect(tEn(`leads.activities.${act}` as never)).not.toBe('—')
      expect(tAr(`leads.activities.${act}` as never)).not.toBe('—')
    }

    const viewingStatuses = ['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'RESCHEDULED']
    for (const vs of viewingStatuses) {
      expect(tEn(`viewings.statuses.${vs}` as never)).not.toBe('—')
      expect(tAr(`viewings.statuses.${vs}` as never)).not.toBe('—')
    }

    const taskPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']
    const taskStatuses = ['TODO', 'OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED']
    for (const tp of taskPriorities) {
      expect(tEn(`tasks.priorities.${tp}` as never)).not.toBe('—')
      expect(tAr(`tasks.priorities.${tp}` as never)).not.toBe('—')
    }
    for (const ts of taskStatuses) {
      expect(tEn(`tasks.statuses.${ts}` as never)).not.toBe('—')
      expect(tAr(`tasks.statuses.${ts}` as never)).not.toBe('—')
    }

    const channels = ['WHATSAPP', 'EMAIL', 'CALL', 'PHONE', 'IN_PERSON', 'SMS', 'NOTE', 'OTHER']
    const directions = ['INBOUND', 'OUTBOUND']
    for (const ch of channels) {
      expect(tEn(`communication.channels.${ch}` as never)).not.toBe('—')
      expect(tAr(`communication.channels.${ch}` as never)).not.toBe('—')
    }
    for (const dir of directions) {
      expect(tEn(`communication.directions.${dir}` as never)).not.toBe('—')
      expect(tAr(`communication.directions.${dir}` as never)).not.toBe('—')
    }
  })

  it('formats pipeline ICU plurals and preserves canonical 12-stage order in EN and AR', () => {
    const tEn = createTranslator({ locale: 'en', messages: enMessages as never })
    const tAr = createTranslator({ locale: 'ar', messages: arMessages as never })

    expect(tEn('pipeline.dealsCount' as never, { count: 1 } as never)).toBe('1 deal')
    expect(tEn('pipeline.dealsCount' as never, { count: 4 } as never)).toBe('4 deals')
    expect(tAr('pipeline.dealsCount' as never, { count: 1 } as never)).toBe('صفقة واحدة')
    expect(tAr('pipeline.dealsCount' as never, { count: 2 } as never)).toBe('صفقتان')
    expect(tAr('pipeline.dealsCount' as never, { count: 5 } as never)).toContain('صفقات')

    expect(tEn('pipeline.summary' as never, { count: 1, amount: '500,000' } as never)).toContain('1 deal')
    expect(tAr('pipeline.summary' as never, { count: 3, amount: '٥٠٠٬٠٠٠' } as never)).toContain('صفقات')
    expect(tEn('pipeline.unrecognizedWarning' as never, { count: 1 } as never)).toContain('1 deal')
    expect(tAr('pipeline.unrecognizedWarning' as never, { count: 2 } as never)).toContain('صفقتان')

    const ordered = getOrderedPipelineStages()
    expect(ordered).toHaveLength(12)
    expect(ordered.map((s) => s.key)).toEqual([...PIPELINE_STAGES])
    expect(ordered.map((s) => s.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])

    for (const stage of PIPELINE_STAGES) {
      const enLabel = getPipelineStageLabel(stage, 'en')
      const arLabel = getPipelineStageLabel(stage, 'ar')
      expect(enLabel.length).toBeGreaterThan(0)
      expect(arLabel.length).toBeGreaterThan(0)
      expect(arLabel).not.toBe(enLabel)
    }
  })
})

describe('CRM date/time/relative formatting, currency neutrality, direction, and RBAC', () => {
  it('formats dates, times, relative timestamps, and numbers in EN and AR', () => {
    const fixedNow = new Date('2026-05-15T12:00:00.000Z')
    const twoDaysAgo = new Date('2026-05-13T12:00:00.000Z')
    const fourDaysAgo = new Date('2026-05-11T12:00:00.000Z')
    const tomorrow = new Date('2026-05-16T12:00:00.000Z')

    expect(formatRelative(twoDaysAgo, 'en', fixedNow)).toBe('2 days ago')
    expect(formatRelative(twoDaysAgo, 'ar', fixedNow)).toBe('أول أمس')
    expect(formatRelative(fourDaysAgo, 'ar', fixedNow)).toContain('أيام')
    expect(formatRelative(tomorrow, 'en', fixedNow)).toBe('tomorrow')
    expect(formatRelative(tomorrow, 'ar', fixedNow)).toBe('غدًا')

    // Date-only strings remain exact in UTC without +/-1 timezone shift
    expect(formatDate('2026-05-15', 'en')).toContain('15')
    expect(formatDate('2026-05-15', 'en')).toContain('May')
    expect(formatDate('2026-05-15', 'ar')).toContain('١٥')
    expect(formatDate('2026-05-15', 'ar')).toContain('مايو')

    expect(formatDateTime('2026-05-15T14:30:00.000Z', { locale: 'en', timeZone: 'UTC' })).toContain('14:30')
    expect(formatTime('2026-05-15T14:30:00.000Z', { locale: 'en', timeZone: 'UTC', hour12: false })).toBe('14:30')
    expect(formatNumber(18, 'ar')).toBe('١٨')

    expect(getLocaleDirection('ar')).toBe('rtl')
    expect(getLocaleDirection('en')).toBe('ltr')
  })

  it('keeps pipeline and customer deal amounts currency-neutral when currency is unspecified', () => {
    const neutralEn = formatAmount(2450000, { locale: 'en' })
    const neutralAr = formatAmount(2450000, { locale: 'ar' })
    expect(neutralEn).toBe('2,450,000')
    expect(neutralEn).not.toMatch(/AED|EGP|SAR|USD/)
    expect(neutralAr).toBe('٢٬٤٥٠٬٠٠٠')
    expect(neutralAr).not.toMatch(/AED|EGP|SAR|ج\.م|د\.إ/)

    expect(formatMoney(2450000, 'SAR', { locale: 'en' })).toContain('SAR')
  })

  it('preserves RBAC access and navigation visibility across all CRM routes', () => {
    expect(can('SALES_AGENT', 'leads', 'read')).toBe(true)
    expect(can('SALES_AGENT', 'leads', 'delete')).toBe(false)
    expect(can('SALES_AGENT', 'customers', 'create')).toBe(true)
    expect(can('SALES_AGENT', 'viewings', 'update')).toBe(true)
    expect(can('SALES_AGENT', 'tasks', 'create')).toBe(true)
    expect(can('SALES_AGENT', 'communications', 'create')).toBe(true)
    expect(can('SALES_AGENT', 'deals', 'read')).toBe(true)

    expect(can('PROPERTY_MANAGER', 'leads', 'read')).toBe(false)
    expect(can('PROPERTY_MANAGER', 'viewings', 'read')).toBe(false)
    expect(can('ACCOUNTANT', 'leads', 'read')).toBe(false)
    expect(can('ACCOUNTANT', 'customers', 'read')).toBe(true)

    const salesAgentNav = getVisibleNavGroups('SALES_AGENT').flatMap((g) => g.items.map((i) => i.id))
    expect(salesAgentNav).toEqual(
      expect.arrayContaining(['leads', 'customers', 'pipeline', 'viewings', 'tasks', 'calendar', 'communication']),
    )

    const propertyManagerNav = getVisibleNavGroups('PROPERTY_MANAGER').flatMap((g) => g.items.map((i) => i.id))
    expect(propertyManagerNav).not.toContain('leads')
    expect(propertyManagerNav).not.toContain('viewings')
    expect(propertyManagerNav).not.toContain('pipeline')
  })
})
