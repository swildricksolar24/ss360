import type { Row } from 'write-excel-file/browser'
import type { CsvValue } from './csv'
import { downloadFile } from './download'

/** How a column's numbers read in Excel. They stay numbers (a date too), so they sort and add up. */
export type ExcelFormat = 'dollars' | 'kw' | 'date'

const formats: Record<ExcelFormat, string> = {
  dollars: '$#,##0;-$#,##0',
  kw: '#,##0.00',
  date: 'mmm d, yyyy',
}

export interface ExcelSheet {
  columns: { label: string; format?: ExcelFormat; align?: 'left' | 'center' | 'right' }[]
  /** One value per column. A date is ISO text, e.g. "2026-12-08T12:00:00". */
  rows: CsvValue[][]
  /** The last row, in bold under a line. */
  total?: CsvValue[]
}

/** Excel counts days from the end of 1899. The day is the one shown on screen, in any time zone. */
function excelDay(iso: string) {
  const d = new Date(iso)
  return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86_400_000
}

/** The sheet's cells: bold headings, the rows, then the total. */
export function excelRows({ columns, rows, total }: ExcelSheet): Row[] {
  const cell = (value: CsvValue, i: number) => {
    const { format, align } = columns[i]
    if (value == null || value === '') return null
    const shown = format === 'date' ? excelDay(String(value)) : value
    return typeof shown === 'number'
      ? { value: shown, type: Number, align, format: format && formats[format] }
      : { value: shown, type: String, align }
  }
  return [
    columns.map((c) => ({ value: c.label, type: String, align: c.align, fontWeight: 'bold' as const })),
    ...rows.map((row) => row.map(cell)),
    ...(total
      ? [
          total.map((value, i) => ({
            ...cell(value, i),
            fontWeight: 'bold' as const,
            topBorderStyle: 'thin' as const,
          })),
        ]
      : []),
  ] as Row[]
}

/** Wide enough for the longest value, in characters, within reason. */
function columnWidths({ columns, rows }: ExcelSheet) {
  return columns.map((c, i) => {
    const longest = Math.max(c.label.length, ...rows.map((r) => (c.format ? 12 : String(r[i] ?? '').length)))
    return { width: Math.min(longest + 3, 70) }
  })
}

/** Saves an Excel file (.xlsx) through the browser's download. Its writer loads the first time it's used. */
export async function downloadExcel(fileName: string, sheet: ExcelSheet) {
  const { default: writeExcelFile } = await import('write-excel-file/browser')
  const file = writeExcelFile(
    excelRows(sheet),
    { columns: columnWidths(sheet), stickyRowsCount: 1, orientation: 'landscape' },
    { worker: false },
  )
  downloadFile(fileName, await file.toBlob())
}
