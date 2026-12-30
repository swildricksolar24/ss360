import Box from '@mui/material/Box'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableFooter from '@mui/material/TableFooter'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import type { ReactNode } from 'react'

export interface PlainColumn<T> {
  label: string
  render: (row: T) => ReactNode
  align?: 'left' | 'center' | 'right'
  /** Keeps short values, such as dates and amounts, on one line. */
  noWrap?: boolean
  /** Holds the column at one width, e.g. to line up tables under each other. */
  width?: number
  /** Under the column, in a last row of totals. The row shows once any column has one. */
  total?: ReactNode
}

export interface PlainTableProps<T> {
  /** Accessible name for the table, e.g. "Equipment". */
  label: string
  columns: PlainColumn<T>[]
  rows: T[]
  getRowId: (row: T, index: number) => string
  emptyText: string
  /** Less room between columns, and headings may wrap, for a table with many of them. */
  tight?: boolean
}

/**
 * A short table to read, inside a card. No search, checkboxes or paging: use <DataTable> for lists.
 * When it's too wide it scrolls sideways, by keyboard too.
 */
export function PlainTable<T>({ label, columns, rows, getRowId, emptyText, tight }: PlainTableProps<T>) {
  if (rows.length === 0) return <Box sx={{ color: 'text.secondary' }}>{emptyText}</Box>
  const hasTotals = columns.some((c) => c.total !== undefined)
  return (
    <TableContainer
      tabIndex={0}
      role="group"
      aria-label={label}
      sx={{ '&:focus-visible': { outline: 3, outlineStyle: 'solid', outlineColor: 'st.focus' } }}
    >
      <Table
        size="small"
        aria-label={label}
        sx={{
          '& th, & td': { px: tight ? 0.5 : 1, py: tight ? 1 : 1.25 },
          '& th': tight ? { verticalAlign: 'bottom' } : { whiteSpace: 'nowrap' },
          '& th:first-of-type, & td:first-of-type': { pl: 0 },
          '& th:last-of-type, & td:last-of-type': { pr: 0 },
          [`& ${hasTotals ? 'tfoot' : 'tbody'} tr:last-child td`]: { borderBottom: 0 },
          '& tfoot td': { typography: 'subtitle2', color: 'text.primary' },
        }}
      >
        <TableHead>
          <TableRow>
            {columns.map((c, i) => (
              <TableCell key={i} align={c.align} sx={{ width: c.width, minWidth: c.width }}>
                {c.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={getRowId(row, i)}>
              {columns.map((c, cell) => (
                <TableCell key={cell} align={c.align} sx={{ whiteSpace: c.noWrap ? 'nowrap' : undefined }}>
                  {c.render(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
        {hasTotals && (
          <TableFooter>
            <TableRow>
              {columns.map((c, i) => (
                <TableCell key={i} align={c.align}>
                  {c.total}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </TableContainer>
  )
}
