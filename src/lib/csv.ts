import { downloadFile } from './download'

export type CsvValue = string | number | null | undefined

/**
 * One CSV cell. Text that starts like a formula gets a leading apostrophe, so a spreadsheet shows
 * it instead of running it. Plain numbers, negative ones included, are left alone.
 */
function cell(value: CsvValue): string {
  if (value == null) return ''
  let text = String(value)
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** Builds the text of a CSV file: a heading row, then one line per row. */
export function toCsv(headings: string[], rows: CsvValue[][]): string {
  return [headings, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
}

/** Saves a CSV file through the browser's download. */
export function downloadCsv(fileName: string, csv: string) {
  // The mark at the start tells Excel the file is UTF-8, so accented names read correctly.
  downloadFile(fileName, new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
}
