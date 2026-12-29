import ExcelJS from 'exceljs'
import { AppError } from './import.types.js'

/** Column keys per sheet, with the English and Arabic header of the template. */
export const SHEETS = {
  projects: {
    names: ['Projects', 'المشروعات'],
    columns: {
      name: ['Name', 'اسم المشروع'],
      developer: ['Developer', 'المطور'],
      city: ['City', 'المدينة'],
      district: ['District', 'الحي'],
    },
  },
  units: {
    names: ['Units', 'الوحدات'],
    columns: {
      project: ['Project', 'المشروع'],
      building: ['Building', 'المبنى'],
      floor: ['Floor', 'الدور'],
      unitNumber: ['Unit number', 'رقم الوحدة'],
      type: ['Type', 'النوع'],
      area: ['Area', 'المساحة'],
      bedrooms: ['Bedrooms', 'غرف النوم'],
      bathrooms: ['Bathrooms', 'الحمامات'],
      price: ['Price', 'السعر'],
      status: ['Status', 'الحالة'],
    },
  },
  clients: {
    names: ['Clients', 'العملاء'],
    columns: {
      name: ['Name', 'الاسم'],
      phone: ['Phone', 'الهاتف'],
      email: ['Email', 'البريد الإلكتروني'],
      city: ['City', 'المدينة'],
      notes: ['Notes', 'ملاحظات'],
    },
  },
  deals: {
    names: ['Deals', 'المبيعات'],
    columns: {
      project: ['Project', 'المشروع'],
      building: ['Building', 'المبنى'],
      unitNumber: ['Unit number', 'رقم الوحدة'],
      client: ['Client phone or email', 'هاتف أو بريد العميل'],
      salePrice: ['Sale price', 'سعر البيع'],
      discount: ['Discount', 'الخصم'],
      contractDate: ['Contract date', 'تاريخ التعاقد'],
    },
  },
  installments: {
    names: ['Installments', 'الأقساط'],
    columns: {
      project: ['Project', 'المشروع'],
      building: ['Building', 'المبنى'],
      unitNumber: ['Unit number', 'رقم الوحدة'],
      dueDate: ['Due date', 'تاريخ الاستحقاق'],
      amount: ['Amount', 'المبلغ'],
      paid: ['Paid amount', 'المدفوع'],
      paidDate: ['Paid date', 'تاريخ الدفع'],
    },
  },
} as const

export type SheetKey = keyof typeof SHEETS
export type Row = { row: number; values: Record<string, string> }
export type Workbook = Record<SheetKey, Row[]>

// shortcut: whole file in memory with these caps; stream it if customers need bigger imports.
export const MAX_FILE_BYTES = 2 * 1024 * 1024
export const MAX_ROWS = 5000

const EASTERN = /[٠-٩۰-۹]/g
const westernDigits = (s: string) => s.replace(EASTERN, (d) => String(d.charCodeAt(0) & 0xf))

function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value === 'object') {
    const v = value as { result?: ExcelJS.CellValue; richText?: { text: string }[]; text?: ExcelJS.CellValue }
    if (v.richText) return v.richText.map((r) => r.text).join('').trim()
    return cellText(v.result ?? v.text ?? null)
  }
  return westernDigits(String(value)).trim()
}

export async function readWorkbook(file: Buffer): Promise<Workbook> {
  const book = new ExcelJS.Workbook()
  try {
    await book.xlsx.load(file as unknown as ArrayBuffer)
  } catch {
    throw new AppError('invalidFile')
  }
  const out: Workbook = { projects: [], units: [], clients: [], deals: [], installments: [] }
  let found = 0
  for (const key of Object.keys(SHEETS) as SheetKey[]) {
    const spec = SHEETS[key]
    const sheet = spec.names.map((n: string) => book.getWorksheet(n)).find(Boolean)
    if (!sheet) continue
    found++
    if (sheet.rowCount > MAX_ROWS + 1) throw new AppError('tooManyRows')
    const columns: [number, string][] = []
    sheet.getRow(1).eachCell((cell, col) => {
      const header = cellText(cell.value).replace(/\*$/, '').trim().toLowerCase()
      const match = Object.entries(spec.columns).find(([, names]) => (names as readonly string[]).some((n) => n.toLowerCase() === header))
      if (match) columns.push([col, match[0]])
    })
    sheet.eachRow((row, number) => {
      if (number === 1) return
      const values = Object.fromEntries(columns.map(([col, name]) => [name, cellText(row.getCell(col).value)]))
      if (Object.values(values).some(Boolean)) out[key].push({ row: number, values })
    })
  }
  if (!found) throw new AppError('noSheets')
  if (Object.values(out).every((rows) => !rows.length)) throw new AppError('empty')
  return out
}

export async function buildTemplate(lang: 'en' | 'ar'): Promise<Buffer> {
  const i = lang === 'ar' ? 1 : 0
  const book = new ExcelJS.Workbook()
  for (const spec of Object.values(SHEETS)) {
    const sheet = book.addWorksheet(spec.names[i], { views: [{ rightToLeft: lang === 'ar', state: 'frozen', ySplit: 1 }] })
    sheet.columns = Object.entries(spec.columns).map(([key, names]) => ({
      header: names[i],
      width: 18,
      // text format keeps the leading zero of phone numbers and unit numbers like 01
      style: key === 'phone' || key === 'unitNumber' || key === 'client' ? { numFmt: '@' } : {},
    }))
    sheet.getRow(1).font = { bold: true }
  }
  return Buffer.from(await book.xlsx.writeBuffer())
}
