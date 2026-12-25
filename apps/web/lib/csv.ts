/**
 * Client-side CSV export utility with:
 * - RFC 4180 quoting
 * - Formula injection protection (prefixes leading =, +, -, @, \t, \r with ')
 * - UTF-8 BOM for proper Arabic/Unicode rendering in Microsoft Excel
 */

export type CsvValue = string | number | boolean | null | undefined

export interface CsvColumn<T> {
  header: string
  value: (row: T) => CsvValue
}

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/

export function escapeCsvCell(raw: CsvValue): string {
  if (raw === null || raw === undefined) return ''
  let str = String(raw)
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function buildCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(',')
  const bodyLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(c.value(row))).join(','),
  )
  return [headerLine, ...bodyLines].join('\r\n')
}

export function downloadCsv<T>(
  filename: string,
  rows: readonly T[],
  columns: readonly CsvColumn<T>[],
): void {
  const safeName = filename.toLowerCase().endsWith('.csv') ? filename : `${filename}.csv`
  const csv = buildCsv(rows, columns)
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = safeName
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
