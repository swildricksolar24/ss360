import { describe, expect, it } from 'vitest'
import { excelRows } from './excel'

const columns = [
  { label: 'Name' },
  { label: 'Approved On', format: 'date' as const },
  { label: 'Paid', format: 'dollars' as const, align: 'right' as const },
]

describe('excelRows', () => {
  it('writes bold headings, then dates and amounts as numbers Excel can sort and add up', () => {
    const [headings, row] = excelRows({ columns, rows: [['Lee, Sam', '2026-12-08T12:00:00', -1500.5]] })
    expect(headings).toMatchObject(columns.map((c) => ({ value: c.label, fontWeight: 'bold' })))
    expect(row).toMatchObject([
      { value: 'Lee, Sam', type: String },
      // December 8, 2026, as Excel counts days.
      { value: 46364, type: Number, format: 'mmm d, yyyy' },
      { value: -1500.5, type: Number, format: '$#,##0;-$#,##0', align: 'right' },
    ])
  })

  it('leaves empty values blank, and keeps text that looks like a formula as text', () => {
    expect(excelRows({ columns, rows: [['=1+1', null, 0]] })[1]).toMatchObject([
      { value: '=1+1', type: String },
      null,
      { value: 0 },
    ])
  })

  it('ends with the total in bold', () => {
    const rows = excelRows({ columns, rows: [], total: ['Total', null, 20] })
    expect(rows).toHaveLength(2)
    expect(rows[1]).toMatchObject([
      { value: 'Total', fontWeight: 'bold' },
      { fontWeight: 'bold' },
      { value: 20, fontWeight: 'bold', topBorderStyle: 'thin' },
    ])
  })
})
