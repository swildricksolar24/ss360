import SearchIcon from '@mui/icons-material/Search'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import InputAdornment from '@mui/material/InputAdornment'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TablePagination from '@mui/material/TablePagination'
import TableRow from '@mui/material/TableRow'
import TableSortLabel from '@mui/material/TableSortLabel'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useMemo, useState, type ReactNode } from 'react'

export interface Column<T> {
  id: string
  label: string
  render: (row: T) => ReactNode
  /** Value to sort by. Columns without one can't be sorted. */
  sortValue?: (row: T) => string | number | null
  align?: 'left' | 'right'
}

export type SortDirection = 'asc' | 'desc'

export interface DataTableProps<T> {
  /** Accessible name for the table, e.g. "Accounts". */
  label: string
  columns: Column<T>[]
  rows: T[]
  getRowId: (row: T) => string
  /** Text the search box matches. Omit to hide the search box. */
  searchText?: (row: T) => string
  searchPlaceholder?: string
  initialSort?: { columnId: string; direction: SortDirection }
  /** Extra filters shown beside the search box (selects, date ranges). */
  filters?: ReactNode
  /** True when the page's own filters are set, so "Clear All" shows. */
  filtersActive?: boolean
  /** Called by "Clear All" so the page can reset its own filters. */
  onClearFilters?: () => void
  emptyText?: string
  pageSizes?: number[]
  /** Set false for short tables that never need paging; all rows show. */
  paging?: boolean
}

function compare(a: string | number | null, b: string | number | null): number {
  if (a === b) return 0
  if (a === null) return 1 // empty values sort last
  if (b === null) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), 'en-US', { numeric: true })
}

/**
 * The portal's list table: search, "Clear All", sortable columns and paging with
 * "Showing 1 to 10 of 24 entries". Wide tables scroll sideways inside their card.
 */
export function DataTable<T>({
  label,
  columns,
  rows,
  getRowId,
  searchText,
  searchPlaceholder = 'Search',
  initialSort,
  filters,
  filtersActive = false,
  onClearFilters,
  emptyText = 'No data found',
  pageSizes = [10, 25, 50],
  paging = true,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState(initialSort ?? null)
  const [page, setPage] = useState(0)
  const [chosenPageSize, setPageSize] = useState(pageSizes[0])
  const pageSize = paging ? chosenPageSize : Math.max(rows.length, 1)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matched =
      needle && searchText ? rows.filter((r) => searchText(r).toLowerCase().includes(needle)) : rows
    const column = sort && columns.find((c) => c.id === sort.columnId)
    if (!sort || !column?.sortValue) return matched
    const value = column.sortValue
    const sign = sort.direction === 'asc' ? 1 : -1
    return [...matched].sort((a, b) => sign * compare(value(a), value(b)))
  }, [rows, query, searchText, sort, columns])

  const lastPage = Math.max(0, Math.ceil(visible.length / pageSize) - 1)
  const currentPage = Math.min(page, lastPage)
  const pageRows = visible.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
  const canClear = query !== '' || filtersActive

  function toggleSort(columnId: string) {
    setSort((s) =>
      s?.columnId === columnId
        ? { columnId, direction: s.direction === 'asc' ? 'desc' : 'asc' }
        : { columnId, direction: 'asc' },
    )
  }

  function clearAll() {
    setQuery('')
    setPage(0)
    onClearFilters?.()
  }

  return (
    <Card sx={{ display: 'flex', flexDirection: 'column' }}>
      {(searchText || filters) && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, p: 2 }}>
          {searchText && (
            <TextField
              size="small"
              type="search"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(0)
              }}
              sx={{ width: { xs: '100%', sm: 280 } }}
              slotProps={{
                htmlInput: { 'aria-label': `Search ${label.toLowerCase()}` },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
          )}
          {filters}
          {canClear && (
            <Button color="info" onClick={clearAll}>
              Clear All
            </Button>
          )}
        </Box>
      )}

      <TableContainer>
        <Table size="small" aria-label={label} sx={{ '& tbody td': { py: 1.75 } }}>
          <TableHead>
            <TableRow>
              {columns.map((c) => (
                <TableCell
                  key={c.id}
                  align={c.align}
                  sortDirection={sort?.columnId === c.id ? sort.direction : false}
                  sx={{
                    bgcolor: 'background.paper',
                    whiteSpace: 'nowrap',
                    py: 1.5,
                  }}
                >
                  {c.sortValue ? (
                    <TableSortLabel
                      active={sort?.columnId === c.id}
                      direction={sort?.columnId === c.id ? sort.direction : 'asc'}
                      onClick={() => toggleSort(c.id)}
                    >
                      {c.label}
                    </TableSortLabel>
                  ) : (
                    c.label
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {pageRows.map((row) => (
              <TableRow key={getRowId(row)} hover>
                {columns.map((c) => (
                  <TableCell key={c.id} align={c.align} sx={{ py: 1.5, typography: 'body1' }}>
                    {c.render(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ py: 6, textAlign: 'center' }}>
                  <Typography color="text.secondary">{emptyText}</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {paging && (
        <TablePagination
          component="div"
          count={visible.length}
          page={currentPage}
          rowsPerPage={pageSize}
          rowsPerPageOptions={pageSizes}
          onPageChange={(_, p) => setPage(p)}
          onRowsPerPageChange={(e) => {
            setPageSize(Number(e.target.value))
            setPage(0)
          }}
          labelRowsPerPage="Show"
          labelDisplayedRows={({ from, to, count }) =>
            count === 0 ? 'No entries' : `Showing ${from} to ${to} of ${count} entries`
          }
        />
      )}
    </Card>
  )
}
