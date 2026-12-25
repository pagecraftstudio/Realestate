import { describe, it, expect } from 'vitest'
import { escapeCsvCell, buildCsv } from '../csv'
import { can, canAny } from '../rbac'

describe('CSV export utility', () => {
  it('returns empty string for nullish values', () => {
    expect(escapeCsvCell(null)).toBe('')
    expect(escapeCsvCell(undefined)).toBe('')
  })

  it('quotes cells containing commas, quotes, or newlines', () => {
    expect(escapeCsvCell('Cairo, Egypt')).toBe('"Cairo, Egypt"')
    expect(escapeCsvCell('Say "hello"')).toBe('"Say ""hello"""')
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"')
  })

  it('neutralizes spreadsheet formula injection prefixes', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)")
    expect(escapeCsvCell('+1+2')).toBe("'+1+2")
    expect(escapeCsvCell('-cmd')).toBe("'-cmd")
    expect(escapeCsvCell('@IMPORTXML')).toBe("'@IMPORTXML")
  })

  it('preserves Arabic UTF-8 strings accurately', () => {
    const csv = buildCsv(
      [{ name: 'أحمد المنصوري', total: 1500000 }],
      [
        { header: 'الاسم', value: (r) => r.name },
        { header: 'الإجمالي', value: (r) => r.total },
      ],
    )
    expect(csv).toBe('الاسم,الإجمالي\r\nأحمد المنصوري,1500000')
  })
})

describe('RBAC frontend mirror', () => {
  it('allows COMPANY_ADMIN and ACCOUNTANT to manage finance resources', () => {
    expect(can('COMPANY_ADMIN', 'payments', 'create')).toBe(true)
    expect(can('ACCOUNTANT', 'commissions', 'update')).toBe(true)
    expect(can('ACCOUNTANT', 'installments', 'update')).toBe(true)
  })

  it('denies VIEWER and SALES_AGENT from mutating finance or team resources', () => {
    expect(can('VIEWER', 'payments', 'create')).toBe(false)
    expect(can('VIEWER', 'commissions', 'update')).toBe(false)
    expect(can('SALES_AGENT', 'commissions', 'update')).toBe(false)
    expect(can('SALES_AGENT', 'users', 'create')).toBe(false)
    expect(can('VIEWER', 'contracts', 'read')).toBe(false)
  })

  it('denies unknown or null roles by default', () => {
    expect(can(null, 'leads', 'read')).toBe(false)
    expect(can(undefined, 'leads', 'read')).toBe(false)
    expect(can('UNKNOWN_ROLE', 'leads', 'read')).toBe(false)
    expect(canAny('VIEWER', [{ resource: 'commissions', action: 'update' }])).toBe(false)
  })
})
