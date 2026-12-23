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
  getPipelineStageLabel,
} from '@/lib/contracts/pipeline-stages'
import { formatAmount, formatMoney } from '@/lib/currency'
import { getVisibleNavGroups } from '@/lib/navigation'
import { can } from '@/lib/rbac'
import {
  formatChartPeriod,
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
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

describe('Dashboard, Analytics, and Reports dictionary parity', () => {
  it.each(['dashboard', 'analytics', 'reports'] as const)(
    'maintains exact key, non-empty, and placeholder parity for %s namespace',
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

  it('resolves all dashboard, analytics, reports, lead source, and funnel keys without fallback', () => {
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

    const leadSources = [
      'WEBSITE',
      'FACEBOOK',
      'INSTAGRAM',
      'WHATSAPP',
      'GOOGLE_ADS',
      'PROPERTY_PORTAL',
      'REFERRAL',
      'PHONE',
      'WALK_IN',
      'MANUAL',
      'IMPORT',
      'OTHER',
    ]

    for (const src of leadSources) {
      expect(tEn(`leads.sources.${src}` as never)).not.toBe('—')
      expect(tAr(`leads.sources.${src}` as never)).not.toBe('—')
    }

    const funnelStages = [
      'NEW',
      'CONTACTED',
      'QUALIFIED',
      'VIEWING_SCHEDULED',
      'VIEWING_COMPLETED',
      'NEGOTIATION',
      'RESERVED',
      'WON',
    ]

    for (const stage of funnelStages) {
      expect(tEn(`leads.statuses.${stage}` as never)).not.toBe('—')
      expect(tAr(`leads.statuses.${stage}` as never)).not.toBe('—')
    }

    expect(tAr('dashboard.title')).toBe('لوحة التحكم')
    expect(tAr('analytics.title')).toBe('التحليلات')
    expect(tAr('reports.title')).toBe('التقارير')
    expect(getLocaleDirection('ar')).toBe('rtl')
    expect(getLocaleDirection('en')).toBe('ltr')
  })
})

describe('Dashboard & Analytics formatting, chart labels, and RBAC preservation', () => {
  it('formats KPI counts, percentages, and chart period labels in English and Arabic', () => {
    expect(formatNumber(42, 'en')).toBe('42')
    expect(formatNumber(42, 'ar')).toBe('٤٢')

    expect(formatPercent(24.5, 'en')).toBe('24.5%')
    expect(formatPercent(24.5, 'ar')).toContain('٢٤٫٥')

    expect(formatDate('2026-05-15', 'en')).toContain('May')
    expect(formatDate('2026-05-15', 'ar')).toContain('مايو')

    expect(formatChartPeriod('2026-05', 'en')).toContain('May')
    expect(formatChartPeriod('2026-05', 'ar')).toContain('مايو')
    expect(formatChartPeriod('2026-05-15', 'ar')).toContain('١٥')
    expect(formatChartPeriod('2026-Q2', 'en')).toBe('Q2 2026')
    expect(formatChartPeriod('2026-Q2', 'ar')).toBe('الربع ٢ ٢٠٢٦')
  })

  it('keeps amounts currency-neutral when unknown and supports explicit ISO currency codes', () => {
    const neutralEn = formatCurrency(3500000, null, 'en')
    const neutralAr = formatCurrency(3500000, undefined, 'ar')
    expect(neutralEn).toBe(formatAmount(3500000, { locale: 'en' }))
    expect(neutralEn).not.toMatch(/AED|EGP|SAR|USD/)
    expect(neutralAr).toBe(formatAmount(3500000, { locale: 'ar' }))
    expect(neutralAr).not.toMatch(/AED|EGP|ج\.م|د\.إ/)

    expect(formatMoney(3500000, 'AED', { locale: 'en' })).toContain('AED')
    expect(formatMoney(3500000, 'EGP', { locale: 'ar' })).toContain('٣٬٥٠٠٬٠٠٠')
  })

  it('localizes all 12 pipeline stage chart labels in English and Arabic', () => {
    for (const stage of PIPELINE_STAGES) {
      const enLabel = getPipelineStageLabel(stage, 'en')
      const arLabel = getPipelineStageLabel(stage, 'ar')
      expect(enLabel.length).toBeGreaterThan(0)
      expect(arLabel.length).toBeGreaterThan(0)
      expect(arLabel).not.toBe(enLabel)
    }
  })

  it('preserves existing Dashboard, Analytics, and Reports RBAC permissions', () => {
    expect(can('COMPANY_ADMIN', 'analytics', 'read')).toBe(true)
    expect(can('SALES_MANAGER', 'analytics', 'read')).toBe(true)
    expect(can('ACCOUNTANT', 'analytics', 'read')).toBe(true)
    expect(can('MARKETING_MANAGER', 'analytics', 'read')).toBe(true)
    expect(can('VIEWER', 'analytics', 'read')).toBe(true)
    expect(can('SALES_AGENT', 'analytics', 'read')).toBe(false)
    expect(can('PROPERTY_MANAGER', 'analytics', 'read')).toBe(false)

    const agentItems = getVisibleNavGroups('SALES_AGENT').flatMap((g) => g.items.map((i) => i.id))
    expect(agentItems).toContain('dashboard')
    expect(agentItems).not.toContain('analytics')
    expect(agentItems).not.toContain('reports')

    const adminItems = getVisibleNavGroups('COMPANY_ADMIN').flatMap((g) => g.items.map((i) => i.id))
    expect(adminItems).toContain('dashboard')
    expect(adminItems).toContain('analytics')
    expect(adminItems).toContain('reports')
  })
})
