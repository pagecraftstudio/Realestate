import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import {
  getIntlMessageFallback,
  handleIntlError,
} from '@/i18n/config'
import {
  DEAL_STATUSES,
  getDealStatusLabel,
  getOrderedDealStatuses,
} from '@/lib/contracts/deal-statuses'
import { formatAmount, formatMoney } from '@/lib/currency'
import { getVisibleNavGroups } from '@/lib/navigation'
import { can } from '@/lib/rbac'
import {
  formatArea,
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

describe('Phase 3 complete dictionary parity & remaining module enum coverage', () => {
  it('has identical top-level namespace set across en.json and ar.json (44 namespaces)', () => {
    const enNs = Object.keys(enMessages).sort()
    const arNs = Object.keys(arMessages).sort()
    expect(enNs).toEqual(arNs)
    expect(enNs).toHaveLength(44)
  })

  it.each([
    'projects',
    'buildings',
    'units',
    'propertyMatching',
    'offers',
    'reservations',
    'deals',
    'contracts',
    'payments',
    'installments',
    'cheques',
    'commissions',
    'marketing',
    'team',
    'settings',
    'publishing',
    'permissions',
    'customerPortal',
    'superadmin',
    'marketplace',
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

  it('resolves all Inventory, Sales, Finance, Marketing, Team, and Settings enums cleanly', () => {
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

    const enumGroups: Array<[string, string[]]> = [
      ['projects.statuses', ['PLANNING', 'UNDER_CONSTRUCTION', 'READY', 'COMPLETED', 'ON_HOLD']],
      ['units.statuses', ['AVAILABLE', 'ON_HOLD', 'RESERVED', 'CONTRACTED', 'SOLD', 'RENTED', 'UNAVAILABLE']],
      ['units.types', ['APARTMENT', 'VILLA', 'TOWNHOUSE', 'DUPLEX', 'PENTHOUSE', 'STUDIO', 'OFFICE', 'SHOP', 'WAREHOUSE', 'LAND_PLOT', 'OTHER']],
      ['units.finishings', ['UNFINISHED', 'SEMI_FINISHED', 'FULLY_FINISHED', 'FURNISHED', 'SUPER_LUX']],
      ['propertyMatching.statuses', ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']],
      ['offers.statuses', ['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'WITHDRAWN']],
      ['reservations.statuses', ['ACTIVE', 'EXPIRED', 'CANCELLED', 'CONVERTED']],
      ['deals.frequencies', ['MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'ANNUAL', 'ONE_TIME', 'CUSTOM']],
      ['contracts.statuses', ['DRAFT', 'SENT', 'SIGNED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED']],
      ['contracts.types', ['SALE', 'RENTAL', 'RESERVATION', 'OTHER']],
      ['payments.methods', ['CASH', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER']],
      ['installments.statuses', ['UPCOMING', 'DUE', 'PARTIALLY_PAID', 'OVERDUE', 'PAID', 'CANCELLED']],
      ['commissions.statuses', ['PENDING', 'APPROVED', 'PAYABLE', 'PAID', 'CANCELLED']],
      ['team.roles', ['SUPER_ADMIN', 'COMPANY_ADMIN', 'SALES_MANAGER', 'SALES_AGENT', 'MARKETING_MANAGER', 'ACCOUNTANT', 'PROPERTY_MANAGER', 'VIEWER']],
      ['team.inviteRoles', ['SUPER_ADMIN', 'COMPANY_ADMIN', 'SALES_MANAGER', 'SALES_AGENT', 'MARKETING_MANAGER', 'ACCOUNTANT', 'PROPERTY_MANAGER', 'VIEWER']],
      ['team.statuses', ['ACTIVE', 'INACTIVE', 'INVITED']],
      ['settings.currencies', ['EGP', 'USD', 'EUR', 'SAR', 'AED']],
      ['settings.timezones', ['Africa/Cairo', 'Asia/Riyadh', 'Asia/Dubai', 'UTC']],
      ['publishing.statuses', ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'PUBLISHED', 'REJECTED', 'SUSPENDED', 'ARCHIVED', 'RESUBMISSION_REQUIRED']],
      ['publishing.participation', ['NOT_ENROLLED', 'ACTIVE', 'PAUSED', 'WITHDRAWN']],
    ]

    for (const [prefix, values] of enumGroups) {
      for (const val of values) {
        const key = `${prefix}.${val}` as never
        const en = tEn(key)
        const ar = tAr(key)
        expect(en, `Fallback in EN for ${prefix}.${val}`).not.toBe('—')
        expect(ar, `Fallback in AR for ${prefix}.${val}`).not.toBe('—')
        expect(en.trim().length).toBeGreaterThan(0)
        expect(ar.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('resolves bilingual DealStatus contract labels for all 6 canonical statuses', () => {
    const ordered = getOrderedDealStatuses()
    expect(ordered).toHaveLength(6)
    expect(ordered.map((d) => d.key)).toEqual([...DEAL_STATUSES])

    for (const status of DEAL_STATUSES) {
      const en = getDealStatusLabel(status, 'en')
      const ar = getDealStatusLabel(status, 'ar')
      expect(en.length).toBeGreaterThan(0)
      expect(ar.length).toBeGreaterThan(0)
      expect(ar).not.toBe(en)
    }
  })

  it('formats 6-form Arabic and English ICU plurals across Inventory, Matching, and Reservations', () => {
    const tEn = createTranslator({ locale: 'en', messages: enMessages as never })
    const tAr = createTranslator({ locale: 'ar', messages: arMessages as never })

    expect(tEn('projects.countSummary' as never, { count: 1 } as never)).toBe('1 project')
    expect(tEn('projects.countSummary' as never, { count: 4 } as never)).toBe('4 projects')
    expect(tAr('projects.countSummary' as never, { count: 1 } as never)).toBe('مشروع واحد')
    expect(tAr('projects.countSummary' as never, { count: 2 } as never)).toBe('مشروعان')
    expect(tAr('projects.countSummary' as never, { count: 5 } as never)).toContain('مشاريع')

    expect(tEn('buildings.countSummary' as never, { count: 1 } as never)).toBe('1 building')
    expect(tAr('buildings.countSummary' as never, { count: 2 } as never)).toBe('مبنيان')

    expect(tEn('propertyMatching.reasonsCount' as never, { count: 1 } as never)).toBe('1 match reason')
    expect(tAr('propertyMatching.reasonsCount' as never, { count: 2 } as never)).toBe('سببا تطابق')

    expect(tEn('reservations.daysLeft' as never, { days: 1 } as never)).toBe('1 day left')
    expect(tEn('reservations.daysLeft' as never, { days: 7 } as never)).toBe('7 days left')
    expect(tAr('reservations.daysLeft' as never, { days: 1 } as never)).toBe('متبقي يوم واحد')
    expect(tAr('reservations.daysLeft' as never, { days: 2 } as never)).toBe('متبقي يومان')
    expect(tAr('reservations.daysLeft' as never, { days: 5 } as never)).toContain('أيام')
  })
})

describe('Phase 3 formatting, currency contract fidelity, and RBAC visibility', () => {
  it('formats area, percentages, dates, and contract-explicit vs neutral amounts', () => {
    expect(formatArea(185, 'en')).toBe('185 m²')
    expect(formatArea(185, 'ar')).toBe('١٨٥ م²')

    expect(formatPercent(-12.5, { locale: 'en', maximumFractionDigits: 1 })).toBe('-12.5%')
    expect(formatPercent(-12.5, { locale: 'ar', maximumFractionDigits: 1 })).toContain('١٢٫٥')

    expect(formatDate('2026-08-20', 'en')).toContain('Aug')
    expect(formatDate('2026-08-20', 'ar')).toContain('أغسطس')
    expect(formatNumber(42, 'ar')).toBe('٤٢')

    // Neutral amounts omit guessed currency codes; Contracts pass explicit currency
    expect(formatAmount(3250000, { locale: 'en' })).toBe('3,250,000')
    expect(formatAmount(3250000, { locale: 'ar' })).toBe('٣٬٢٥٠٬٠٠٠')
    expect(formatMoney(3250000, 'AED', { locale: 'en' })).toContain('AED')
    expect(formatMoney(3250000, 'EGP', { locale: 'ar' })).toContain('٣٬٢٥٠٬٠٠٠')
  })

  it('preserves RBAC access and visible navigation items across operational roles', () => {
    expect(can('PROPERTY_MANAGER', 'projects', 'read')).toBe(true)
    expect(can('PROPERTY_MANAGER', 'units', 'update')).toBe(true)
    expect(can('PROPERTY_MANAGER', 'commissions', 'read')).toBe(false)

    expect(can('ACCOUNTANT', 'payments', 'read')).toBe(true)
    expect(can('ACCOUNTANT', 'installments', 'read')).toBe(true)
    expect(can('ACCOUNTANT', 'commissions', 'read')).toBe(true)
    expect(can('ACCOUNTANT', 'campaigns', 'read')).toBe(false)

    expect(can('MARKETING_MANAGER', 'campaigns', 'create')).toBe(true)
    expect(can('MARKETING_MANAGER', 'settings', 'read')).toBe(false)

    expect(can('COMPANY_ADMIN', 'settings', 'update')).toBe(true)
    expect(can('COMPANY_ADMIN', 'users', 'create')).toBe(true)
    expect(can('VIEWER', 'deals', 'read')).toBe(true)
    expect(can('VIEWER', 'contracts', 'read')).toBe(false)
    expect(can('VIEWER', 'contracts', 'delete')).toBe(false)

    const accountantNav = getVisibleNavGroups('ACCOUNTANT').flatMap((g) => g.items.map((i) => i.id))
    expect(accountantNav).toEqual(
      expect.arrayContaining(['payments', 'installments', 'commissions', 'contracts', 'deals']),
    )
    expect(accountantNav).not.toContain('marketing')
    expect(accountantNav).not.toContain('settings')
  })
})
