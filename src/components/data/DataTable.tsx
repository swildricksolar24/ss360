import DownloadIcon from '@mui/icons-material/FileDownloadOutlined'
import SearchIcon from '@mui/icons-material/Search'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Checkbox from '@mui/material/Checkbox'
import InputAdornment from '@mui/material/InputAdornment'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableFooter from '@mui/material/TableFooter'
import TableHead from '@mui/material/TableHead'
import TablePagination from '@mui/material/TablePagination'
import TableRow from '@mui/material/TableRow'
import TableSortLabel from '@mui/material/TableSortLabel'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import Snackbar from '@mui/material/Snackbar'
import type { Theme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { downloadCsv, toCsv, type CsvValue } from '../../lib/csv'
import { downloadExcel, type ExcelFormat } from '../../lib/excel'
import { formatNumber } from '../../lib/format'
import { fontSize, motion, size, textStyle } from '../../theme'
import { visuallyHiddenSx } from '../form/fieldLayout'
import { ManageColumnsPanel } from './ManageColumnsPanel'
import { TableActionsMenu, type TableAction } from './TableActionsMenu'
import {
  applyFilters,
  compareValues,
  noFilters,
  orderLabels,
  type FilterState,
  type TableFilter,
} from './tableFilters'
import { CardList } from './CardList'
import { FilterTool, SortTool, ViewToggle } from './TableTools'
import { defaultSettings, useColumnSettings } from './useColumnSettings'

export interface Column<T> {
  id: string
  label: string
  render: (row: T) => ReactNode
  /** Value to sort by. Columns without one can't be sorted. */
  sortValue?: (row: T) => string | number | null
  align?: 'left' | 'center' | 'right'
  /**
   * Room for the column's widest value, in px. Widths are fixed so the table doesn't move when
   * its rows change; on wide screens the columns share the extra space.
   */
  width: number
  /** Lets a long heading use two lines, for tables with no room to spare. */
  wrapLabel?: boolean
  /** The column's value in a downloaded file. Defaults to the text shown in the cell. */
  exportValue?: (row: T) => CsvValue
  /** The column's number or ISO date in an Excel file, and how it reads there. Defaults to the downloaded value. */
  excel?: { value: (row: T) => number | string | null; format: ExcelFormat }
  /** Shown in a "Total" row under the table, from every row that matches the search and filters. */
  total?: (rows: T[]) => ReactNode
  /** Hidden until it's turned on in Manage Columns. */
  defaultHidden?: boolean
  /** Stays on the left when the table scrolls sideways, unless changed in Manage Columns. */
  defaultFrozen?: boolean
}

export type SortDirection = 'asc' | 'desc'

export interface DataTableProps<T> {
  /** Accessible name for the table, e.g. "Accounts". */
  label: string
  columns: Column<T>[]
  rows: T[]
  /**
   * Every row before the page's own filters. Pass it when the page has filters, so checked rows
   * they hide are still downloaded.
   */
  allRows?: T[]
  getRowId: (row: T) => string
  /** What a row's checkbox is called for screen readers. Defaults to the row's id. */
  rowLabel?: (row: T) => string
  /** Text the search box matches. Omit to hide the search box. */
  searchText?: (row: T) => string
  /** Lets the search box get shorter, so a date filter and "Actions" fit beside it on one line. */
  shortSearch?: boolean
  /**
   * Where the search and the tools go. "inside" (the default): in the card, over the rows. "above", as
   * in House Cue: on one line over the card (search, Filter, Sort, Actions, then `toolbarEnd`), with the
   * filters (`filterGroups`) in a box of chips, and a bar over the rows with `actions` once any are checked.
   * "strip": the same line, in the card, on a pale strip over the column headings. The
   * card gets a dark green outline.
   */
  tools?: 'inside' | 'above' | 'strip'
  /** With tools="above" or "strip": the Filter box's groups. The table filters `rows` itself. */
  filterGroups?: TableFilter<T>[]
  /** With tools="above" or "strip": at the end of the line, e.g. an Add button. */
  toolbarEnd?: ReactNode
  /**
   * Fills the room it is given (a <ListPage>): the rows scroll inside the card under column headings
   * that stay put, with the paging always in view.
   */
  fillHeight?: boolean
  /**
   * A click anywhere on a row opens its record: the row's first link, e.g. the account number, or a
   * `<TableButton opensRow>` that opens it on the page. Its other buttons, checkbox and links still do
   * their own thing; the keyboard uses the link or button itself.
   */
  rowOpensLink?: boolean
  /**
   * Shows only this many rows (after search, filters and sort), with "Show all (n)" under them in
   * place of paging. For tables that share a page with others.
   */
  preview?: number
  /** Turn off for a table whose rows can't be picked: no checkbox column at all. */
  checkable?: boolean
  /** A checkbox at the top of the checkbox column that checks every row the search and filters show. */
  selectAll?: boolean
  initialSort?: { columnId: string; direction: SortDirection }
  /** Rows that stay above the others, however the table is sorted. */
  pinned?: (row: T) => boolean
  /** Lines of text each row has room for. Use 2 when names or addresses wrap. */
  rowLines?: 1 | 2 | 3
  /**
   * For tables with many columns: text and spacing shrink with the table so every column fits
   * without scrolling, and column widths follow their contents. Below 700px it scrolls instead,
   * because the text would be too small to read.
   */
  fit?: boolean
  /** Extra filters shown beside the search box (selects, date ranges). */
  filters?: ReactNode
  /** True when the page's own filters are set, so "Clear All" shows. */
  filtersActive?: boolean
  /** Called by "Clear All" so the page can reset its own filters. */
  onClearFilters?: () => void
  /** "Clear All" leaves rows checked. For picking people or things over several searches. */
  clearKeepsChecks?: boolean
  emptyText?: string
  pageSizes?: number[]
  /** Set false for short tables that never need paging; all rows show. */
  paging?: boolean
  /**
   * Turns on the "Actions" menu with Download and Manage Columns. Column choices are remembered in
   * the browser under this name, so keep it the same between releases.
   */
  tableId?: string
  /** Adds "Export To Excel" to the "Actions" menu. The file's name, without ".xlsx". */
  excelName?: string
  /** Prints every row that matches the search, not just the page on screen. For reports. */
  printAllRows?: boolean
  /**
   * Buttons at the end of every row, e.g. View and Download. Not a column, so they stay out of
   * Manage Columns, downloads and printing.
   */
  rowActions?: { width: number; render: (row: T) => ReactNode }
  /** What the page can do with the checked rows, listed first in the "Actions" menu. */
  actions?: TableAction[]
  /** Says why some of those are off. Shown with them. */
  actionsHint?: string
  /** Pass both of these when the page needs to know which rows are checked, by id. */
  selected?: ReadonlySet<string>
  onSelectedChange?: (selected: ReadonlySet<string>) => void
}

/** A column's value for a file: what the cell shows, or its sort value when it shows a chip or link. */
function fileValue<T>(column: Column<T>, row: T): CsvValue {
  if (column.exportValue) return column.exportValue(row)
  const shown = column.render(row)
  if (typeof shown === 'string' || typeof shown === 'number') return shown === '--' ? null : shown
  return column.sortValue?.(row)
}

const checkboxColumnWidth = 46
const fitCheckboxColumnWidth = 32

/** Keeps a cell in place while the table scrolls sideways. Not on phones, where it'd fill the screen. */
const stickySx = (left: number, edge: boolean) => ({
  position: { sm: 'sticky' },
  '@media print': { position: 'static' },
  left: { sm: left },
  zIndex: 1,
  borderRight: edge ? { sm: 1 } : undefined,
  borderRightColor: { sm: 'divider' },
})

/** Keeps a row's buttons in reach at the right edge while a wide table scrolls. */
/** Takes the room left in a column that fills the page (<DataTable fillHeight>). */
const fillSx = { flex: 1, minHeight: 0, '@media print': { flex: 'none' } }

const rowActionsSx = {
  position: { xs: 'relative', sm: 'sticky' },
  right: 0,
  zIndex: 1,
  bgcolor: 'inherit',
} as const

/** Sizes the checkbox column so its boxes line up with the search box above. */
const checkboxCellSx = {
  // Doubled up to win over MUI's own small checkbox cell.
  '&.MuiTableCell-paddingCheckbox': {
    width: checkboxColumnWidth,
    p: 0,
    pl: 0.875,
    bgcolor: 'inherit',
    displayPrint: 'none',
    '& > *': { p: 1.125 },
  },
}

/** See the `fit` prop. */
const fitSx = {
  ...textStyle.fitTable,
  '& .MuiTableCell-root.MuiTableCell-root, & .MuiTypography-root': {
    fontSize: 'inherit',
    lineHeight: 'inherit',
  },
  '& th, & td:not(.MuiTableCell-paddingCheckbox)': { px: '0.3em' },
  // A little room between the last column and the card's edge.
  '& tr > :last-child:not(.MuiTableCell-paddingCheckbox)': { pr: '0.8em' },
  '& td a': { whiteSpace: 'nowrap' },
  '& th.MuiTableCell-root.MuiTableCell-root': { fontWeight: 500, fontSize: '0.95em' },
  '& .MuiTableCell-paddingCheckbox.MuiTableCell-root.MuiTableCell-root': {
    width: fitCheckboxColumnWidth,
    pl: 0.5,
    '& > *': { p: 0.5 },
  },
  // Only the sorted column has an arrow, after its last word, so the others don't need room for one.
  '& .MuiTableSortLabel-root': { display: 'inline' },
  '& .MuiTableSortLabel-icon': { fontSize: '1.1em', m: 0, verticalAlign: 'text-bottom' },
  '& .MuiTableSortLabel-root:not(.Mui-active) .MuiTableSortLabel-icon': { display: 'none' },
  '@container (max-width: 699px)': { fontSize: textStyle.fitTableNarrow.fontSize, minWidth: 'max-content' },
} as const

/** True while the browser prints, so everything can be on the page. */
function usePrinting(enabled: boolean) {
  const [printing, setPrinting] = useState(false)
  useEffect(() => {
    if (!enabled) return
    // The browser takes its picture right after this event, so the change can't wait.
    const start = () => flushSync(() => setPrinting(true))
    const end = () => setPrinting(false)
    window.addEventListener('beforeprint', start)
    window.addEventListener('afterprint', end)
    return () => {
      window.removeEventListener('beforeprint', start)
      window.removeEventListener('afterprint', end)
    }
  }, [enabled])
  return printing
}

/**
 * The portal's list table: a checkbox on every row, search, "Clear All", sortable columns and
 * paging with "Showing 1 to 10 of 24 entries". Column widths and row heights are fixed, so nothing
 * moves when the rows change. Wide tables scroll sideways inside their card.
 */
export function DataTable<T>({
  label,
  columns,
  rows,
  getRowId,
  rowLabel = getRowId,
  searchText,
  shortSearch = false,
  tools = 'inside',
  filterGroups,
  toolbarEnd,
  fillHeight = false,
  rowOpensLink = false,
  preview,
  checkable = true,
  selectAll = false,
  initialSort,
  pinned,
  rowLines = 1,
  fit = false,
  filters,
  filtersActive = false,
  onClearFilters,
  clearKeepsChecks = false,
  emptyText = 'No data found',
  pageSizes = [10, 25, 50],
  paging = true,
  allRows = rows,
  tableId,
  excelName,
  printAllRows = false,
  rowActions,
  actions,
  actionsHint,
  selected: givenSelected,
  onSelectedChange,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState(initialSort ?? null)
  const [page, setPage] = useState(0)
  const [chosenPageSize, setPageSize] = useState(pageSizes[0])
  const [showingAll, setShowingAll] = useState(false)
  // Kept by id, so rows stay checked through sorting, paging, searching and filtering.
  const [ownSelected, setOwnSelected] = useState<ReadonlySet<string>>(new Set())
  const selected = givenSelected ?? ownSelected
  const setSelected = onSelectedChange ?? setOwnSelected
  const { settings, save, visibleColumns, frozenCount } = useColumnSettings(tableId, columns)
  const widthAt = (scale: number) =>
    (checkable ? checkboxColumnWidth : 0) +
    visibleColumns.reduce((total, c) => total + Math.round(c.width * scale), 0) +
    (rowActions?.width ?? 0)
  // How wide the card is, to tell when the table no longer fits and would scroll sideways.
  const cardRef = useRef<HTMLDivElement>(null)
  const [cardWidth, setCardWidth] = useState(0)
  useEffect(() => {
    const element = cardRef.current
    if (tools === 'inside' || !element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setCardWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [tools])
  // Where its columns don't fit, the text is smaller, and the columns with it. Buttons keep their size.
  const small = !fit && cardWidth > 0 && cardWidth < widthAt(1)
  const scale = small ? fontSize.caption / fontSize.small : 1
  const columnWidth = (c: { width: number }) => Math.round(c.width * scale)
  const tableMinWidth = widthAt(scale)
  // Still too narrow: a toggle offers the rows as cards. The choice is kept for next time.
  const narrow = tools !== 'inside' && !fit && cardWidth > 0 && cardWidth < tableMinWidth
  const viewKey = `ss360-view-${tableId ?? label}`
  const [cardView, setCardViewState] = useState(() => {
    try {
      return localStorage.getItem(viewKey) === 'cards'
    } catch {
      return false
    }
  })
  function setCardView(cards: boolean) {
    setCardViewState(cards)
    try {
      localStorage.setItem(viewKey, cards ? 'cards' : 'table')
    } catch {
      // Private windows can refuse; the choice still holds until the page is left.
    }
  }
  const showCards = narrow && cardView
  const [managingColumns, setManagingColumns] = useState(false)
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const printing = usePrinting(printAllRows)
  const previewing = preview !== undefined && !showingAll && !printing
  const pages = paging && preview === undefined
  const pageSize = previewing ? preview : pages && !printing ? chosenPageSize : Math.max(rows.length, 1)
  const strip = tools === 'strip'
  /** One line of tools (search, Filter, Sort, Actions), over the card or on a strip in it. */
  const above = tools !== 'inside'
  // Where focus goes back to after an action from the bar over checked rows, which leaves with them.
  const selectAllRef = useRef<HTMLInputElement>(null)
  const [filterState, setFilterState] = useState<FilterState>(noFilters)
  const compactTools = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const filtered = useMemo(
    () => (filterGroups ? applyFilters(rows, filterGroups, filterState) : rows),
    [rows, filterGroups, filterState],
  )
  const sortColumns = columns
    .filter((c) => c.sortValue)
    .map((c) => ({ id: c.id, label: c.label, orders: orderLabels(rows.slice(0, 20).map(c.sortValue!)) }))

  const sorted = useMemo(() => {
    const column = sort && columns.find((c) => c.id === sort.columnId)
    return (list: T[]) => {
      if (!sort || !column?.sortValue) return list
      const value = column.sortValue
      return [...list].sort((a, b) => compareValues(value(a), value(b), sort.direction))
    }
  }, [sort, columns])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = sorted(
      needle && searchText ? filtered.filter((r) => searchText(r).toLowerCase().includes(needle)) : filtered,
    )
    return pinned ? [...list.filter(pinned), ...list.filter((r) => !pinned(r))] : list
  }, [filtered, query, searchText, sorted, pinned])

  const lastPage = Math.max(0, Math.ceil(visible.length / pageSize) - 1)
  const currentPage = Math.min(page, lastPage)
  const pageRows = visible.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
  const resorted = sort?.columnId !== initialSort?.columnId || sort?.direction !== initialSort?.direction
  const canClear = query !== '' || filtersActive || resorted

  function toggleSort(columnId: string) {
    setSort((s) =>
      s?.columnId === columnId
        ? { columnId, direction: s.direction === 'asc' ? 'desc' : 'asc' }
        : { columnId, direction: 'asc' },
    )
  }

  function setChecked(id: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) next.add(id)
    else next.delete(id)
    setSelected(next)
  }

  const shownIds = visible.map(getRowId)
  const allShownChecked = shownIds.length > 0 && shownIds.every((id) => selected.has(id))
  const someShownChecked = shownIds.some((id) => selected.has(id))
  /** Select all: checks or unchecks every row the search and filters show, on every page. */
  function checkAllShown(checked: boolean) {
    const next = new Set(selected)
    for (const id of shownIds) {
      if (checked) next.add(id)
      else next.delete(id)
    }
    setSelected(next)
  }

  /** A click on a row that isn't on one of its own controls opens the row's first link. */
  function openRowLink(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement
    // A row's menus open in a layer of their own, but their clicks still bubble here through React.
    if (!event.currentTarget.contains(target)) return
    if (
      target.closest('a, button, input, label, [role="button"], .MuiTableCell-paddingCheckbox, .row-actions')
    )
      return
    // Selecting text to copy it isn't a click to open.
    if (window.getSelection()?.toString()) return
    const row = event.currentTarget
    ;(
      row.querySelector<HTMLElement>('[data-opens-row]') ?? row.querySelector<HTMLElement>('a[href]')
    )?.click()
  }

  /** The checked rows, or every row that matches the search and filters when none are checked. */
  const rowsToSave = () =>
    selected.size > 0 ? sorted(allRows.filter((r) => selected.has(getRowId(r)))) : visible

  const savedNotice = (fileName: string, count: number) =>
    setDownloaded(`${fileName} downloaded with ${count} ${count === 1 ? 'row' : 'rows'}`)

  function download() {
    const chosen = rowsToSave()
    const fileName = `${label}.csv`
    downloadCsv(
      fileName,
      toCsv(
        visibleColumns.map((c) => c.label),
        chosen.map((r) => visibleColumns.map((c) => fileValue(c, r))),
      ),
    )
    savedNotice(fileName, chosen.length)
  }

  const hasTotals = visibleColumns.some((c) => c.total)

  /** The same rows and columns as Download, with the table's Total row, as an Excel file. */
  async function exportExcel() {
    const chosen = rowsToSave()
    const fileName = `${excelName}.xlsx`
    const value = (c: Column<T>, r: T) => (c.excel ? c.excel.value(r) : fileValue(c, r))
    try {
      await downloadExcel(fileName, {
        columns: visibleColumns.map((c) => ({ label: c.label, align: c.align, format: c.excel?.format })),
        rows: chosen.map((r) => visibleColumns.map((c) => value(c, r))),
        total: hasTotals
          ? visibleColumns.map((c, i) =>
              c.total && c.excel
                ? chosen.reduce((sum, r) => sum + Number(c.excel!.value(r) ?? 0), 0)
                : i === 0
                  ? 'Total'
                  : null,
            )
          : undefined,
      })
      savedNotice(fileName, chosen.length)
    } catch {
      setDownloaded("The Excel file couldn't be made. Please try again.")
    }
  }

  /** Extra styles for a cell in one of the frozen columns, which always come first. */
  function frozenSx(index: number) {
    // Without fixed widths, only the first column's place is known.
    if (index >= frozenCount || (fit && index > 0)) return {}
    const before = visibleColumns.slice(0, index).reduce((total, c) => total + columnWidth(c), 0)
    // Overlaps its neighbor by 1px, so nothing shows through a gap between them when zoomed.
    return stickySx(
      (checkable ? (fit ? fitCheckboxColumnWidth : checkboxColumnWidth) - 1 : 0) + before - index,
      scrolled && index === frozenCount - 1,
    )
  }
  const checkboxSx = frozenCount > 0 ? { ...checkboxCellSx, ...stickySx(0, false) } : checkboxCellSx
  /** A pinned column heading sits over the rows, and a frozen one over the frozen cells too. */
  const pinnedHeadSx = (frozen: boolean) =>
    fillHeight ? { top: 0, zIndex: frozen ? 3 : 2, bgcolor: 'background.paper' } : {}

  /** Back to how the table opened, as on live: search, filters, sorting and checked rows. */
  function clearAll() {
    setQuery('')
    setPage(0)
    setSort(initialSort ?? null)
    if (!clearKeepsChecks) setSelected(new Set())
    onClearFilters?.()
  }

  function changeFilters(next: FilterState) {
    setFilterState(next)
    setPage(0)
  }

  const searchField = searchText && (
    <TextField
      size={above ? 'medium' : 'small'}
      type="search"
      // Every search box just says "Search", at the user's request.
      placeholder="Search"
      value={query}
      onChange={(e) => {
        setQuery(e.target.value)
        setPage(0)
      }}
      sx={
        above
          ? // Takes the room the buttons leave; white, as it sits on the page or the strip.
            {
              flex: { xs: '1 1 100%', sm: '1 1 auto' },
              minWidth: { sm: 160 },
              '& .MuiOutlinedInput-root': { bgcolor: 'st.surface' },
            }
          : // Gives up a little width to keep "Clear All" on the same line as the date filters.
            { flex: { xs: '1 1 100%', sm: shortSearch ? '1 1 200px' : '1 1 480px' }, maxWidth: { sm: 560 } }
      }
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
  )

  // The line of tools: one line on a laptop; the search gets its own line on a phone.
  const toolbar = above && (
    <Box
      sx={{
        display: 'flex',
        displayPrint: 'none',
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        alignItems: 'center',
        gap: 1.5,
        ...(strip && { px: 1.5, py: 1, bgcolor: 'st.toolStrip', borderBottom: 1, borderColor: 'divider' }),
      }}
    >
      {searchField}
      {filterGroups && filterGroups.length > 0 && (
        <FilterTool
          label={label}
          filters={filterGroups}
          rows={rows}
          state={filterState}
          onChange={changeFilters}
          compact={compactTools}
        />
      )}
      {sortColumns.length > 0 && (
        <SortTool
          label={label}
          columns={sortColumns}
          sort={sort}
          initial={initialSort ?? null}
          onChange={(s) => {
            setSort(s)
            setPage(0)
          }}
          compact={compactTools}
        />
      )}
      {narrow && <ViewToggle cards={cardView} onChange={setCardView} />}
      {tableId && (
        <TableActionsMenu
          plain
          compact={compactTools}
          selectedCount={0}
          // The same actions as the bar over checked rows, so they are found here too.
          actions={actions}
          actionsHint={actionsHint}
          onDownload={download}
          downloadDisabled={selected.size === 0 && visible.length === 0}
          onExportExcel={excelName ? () => void exportExcel() : undefined}
          onManageColumns={() => setManagingColumns(true)}
        />
      )}
      {toolbarEnd && <Box sx={{ flex: 'none', ml: { xs: 'auto', sm: 0 } }}>{toolbarEnd}</Box>}
    </Box>
  )

  // Over the rows once any are checked: how many, and what can be done to them.
  const selectionBar = above && selected.size > 0 && (
    <Box
      sx={{
        display: 'flex',
        displayPrint: 'none',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1,
        px: 2,
        py: 1,
        bgcolor: 'st.accentBg',
        borderBottom: 1,
        borderColor: 'st.accentLine',
      }}
    >
      <Typography sx={{ ...textStyle.label, mr: 1 }}>{selected.size} selected</Typography>
      {actions?.map((a) => (
        <Button
          key={a.label}
          size="small"
          startIcon={a.icon}
          disabled={a.disabled}
          onClick={() => {
            // A window it opens gives focus back here when it closes, as the button may be gone by then.
            selectAllRef.current?.focus()
            a.onSelect()
          }}
        >
          {a.label}
        </Button>
      ))}
      {tableId && (
        <Button size="small" startIcon={<DownloadIcon fontSize="small" />} onClick={download}>
          Download
        </Button>
      )}
      {actionsHint && (
        <Typography variant="body2" color="textSecondary">
          {actionsHint}
        </Typography>
      )}
      <Button size="small" color="info" onClick={() => setSelected(new Set())} sx={{ ml: 'auto' }}>
        Clear Selection
      </Button>
    </Box>
  )

  const card = (
    <Card
      ref={cardRef}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        ...(strip && { borderColor: 'st.cardOutline' }),
        ...(fillHeight && fillSx),
      }}
    >
      {!above && (searchText || filters || tableId) && (
        <Box
          sx={{
            display: 'flex',
            displayPrint: 'none',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1.5,
            p: 1.5,
          }}
        >
          {searchField}
          {filters}
          {/* Always takes up its space, so the table doesn't move when it appears. */}
          <Button
            color="info"
            onClick={clearAll}
            sx={{
              visibility: canClear ? 'visible' : 'hidden',
              opacity: canClear ? 1 : 0,
              transition: `opacity ${motion.filter}ms ease`,
              '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            }}
          >
            Clear All
          </Button>
          {tableId && (
            <TableActionsMenu
              selectedCount={selected.size}
              actions={actions}
              actionsHint={actionsHint}
              onDownload={download}
              downloadDisabled={selected.size === 0 && visible.length === 0}
              onExportExcel={excelName ? () => void exportExcel() : undefined}
              onManageColumns={() => setManagingColumns(true)}
            />
          )}
        </Box>
      )}
      {strip && toolbar}
      {selectionBar}

      {showCards ? (
        <Box sx={fillHeight ? { ...fillSx, overflow: 'auto' } : undefined}>
          <CardList
            label={label}
            rows={pageRows}
            columns={visibleColumns}
            getRowId={getRowId}
            rowLabel={rowLabel}
            selected={selected}
            onCheck={setChecked}
            selectAll={
              selectAll
                ? {
                    checked: allShownChecked,
                    indeterminate: someShownChecked && !allShownChecked,
                    disabled: visible.length === 0,
                    onChange: checkAllShown,
                    ref: selectAllRef,
                  }
                : undefined
            }
            rowActions={rowActions?.render}
            onOpen={rowOpensLink ? openRowLink : undefined}
            emptyText={emptyText}
          />
        </Box>
      ) : (
        <TableContainer
          sx={{
            containerType: 'inline-size',
            ...(fillHeight && { ...fillSx, overflow: 'auto' }),
            '@media print': { containerType: 'normal', overflow: 'visible' },
          }}
          onScroll={(e) => setScrolled(e.currentTarget.scrollLeft > 0)}
        >
          <Table
            size="small"
            stickyHeader={fillHeight}
            aria-label={label}
            sx={{
              tableLayout: fit ? 'auto' : 'fixed',
              // Not "collapse": frozen cells would leave their borders behind when scrolling.
              borderCollapse: 'separate',
              minWidth: fit ? undefined : tableMinWidth,
              // Tighter than MUI's 16px, to make room for the checkbox column.
              '& th, & td:not(.MuiTableCell-paddingCheckbox)': { px: small ? 1 : 1.5 },
              '& tbody td:not(.MuiTableCell-paddingCheckbox)': {
                py: 0.5,
                height: [size.tableRow, size.tableRowTwoLines, size.tableRowThreeLines][rowLines - 1],
                overflowWrap: 'break-word',
              },
              ...(small && {
                '& tbody td, & tfoot td, & tbody .MuiTypography-root': {
                  fontSize: textStyle.tiny.fontSize,
                  lineHeight: textStyle.tiny.lineHeight,
                },
              }),
              ...(fit && fitSx),
              // On paper the columns shrink to fit the sheet, and rows aren't split between sheets.
              '@media print': {
                tableLayout: 'auto',
                fontSize: textStyle.small.fontSize,
                // A table with many columns prints smaller, so none are cut off.
                zoom: visibleColumns.length > 10 ? 0.8 : undefined,
                minWidth: 0,
                '& tr': { breakInside: 'avoid' },
                '& th, & tfoot td:not(.MuiTableCell-paddingCheckbox), & tbody td:not(.MuiTableCell-paddingCheckbox)':
                  {
                    width: 'auto',
                    px: 0.75,
                    typography: 'body2',
                  },
                '& th.MuiTableCell-root.MuiTableCell-root': { whiteSpace: 'normal' },
                // Numbers stay in one piece.
                '& td a': { whiteSpace: 'nowrap' },
                '& .MuiTableSortLabel-icon': { display: 'none' },
                // Browsers repeat a table's footer on every sheet; the total belongs at the end.
                '& tfoot': { display: 'table-row-group' },
                '& tfoot td.MuiTableCell-root.MuiTableCell-root': { fontWeight: 600 },
              },
            }}
          >
            <TableHead>
              <TableRow sx={{ bgcolor: 'background.paper' }}>
                {!checkable ? null : selectAll ? (
                  // Not a column heading: it names no column.
                  <TableCell component="td" padding="checkbox" sx={{ ...checkboxSx, ...pinnedHeadSx(true) }}>
                    <Checkbox
                      size="small"
                      checked={allShownChecked}
                      indeterminate={someShownChecked && !allShownChecked}
                      disabled={visible.length === 0}
                      onChange={(e) => checkAllShown(e.target.checked)}
                      slotProps={{
                        input: { 'aria-label': `Select all ${label.toLowerCase()}`, ref: selectAllRef },
                      }}
                    />
                  </TableCell>
                ) : (
                  // No heading and no "select all" unless the page asks for it.
                  <TableCell
                    component="td"
                    padding="checkbox"
                    sx={{ ...checkboxSx, ...pinnedHeadSx(true) }}
                  />
                )}
                {visibleColumns.map((c, i) => (
                  <TableCell
                    key={c.id}
                    align={c.align}
                    sortDirection={sort?.columnId === c.id ? sort.direction : false}
                    sx={{
                      width: fit ? undefined : columnWidth(c),
                      bgcolor: 'background.paper',
                      whiteSpace: c.wrapLabel || fit ? 'normal' : 'nowrap',
                      py: 0.75,
                      ...frozenSx(i),
                      ...pinnedHeadSx(i < frozenCount),
                    }}
                  >
                    {c.sortValue ? (
                      <TableSortLabel
                        active={sort?.columnId === c.id}
                        direction={sort?.columnId === c.id ? sort.direction : 'asc'}
                        onClick={() => toggleSort(c.id)}
                        // The arrow sits outside a centered heading, so the words line up with the values.
                        sx={
                          c.align === 'center'
                            ? {
                                position: 'relative',
                                '& .MuiTableSortLabel-icon': { position: 'absolute', left: '100%' },
                              }
                            : undefined
                        }
                      >
                        {c.label}
                      </TableSortLabel>
                    ) : (
                      c.label
                    )}
                  </TableCell>
                ))}
                {rowActions && (
                  <TableCell
                    sx={{
                      position: 'relative',
                      width: fit ? undefined : rowActions.width,
                      displayPrint: 'none',
                      ...(!fit && rowActionsSx),
                    }}
                  >
                    <Box component="span" sx={visuallyHiddenSx}>
                      Actions
                    </Box>
                  </TableCell>
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {pageRows.map((row) => {
                const id = getRowId(row)
                return (
                  <TableRow
                    key={id}
                    hover
                    selected={selected.has(id)}
                    onClick={rowOpensLink ? openRowLink : undefined}
                    // Frozen cells take their row's color, so it can't be see-through.
                    sx={{ bgcolor: 'background.paper', cursor: rowOpensLink ? 'pointer' : undefined }}
                  >
                    {checkable && (
                      <TableCell padding="checkbox" sx={checkboxSx}>
                        <Checkbox
                          size="small"
                          checked={selected.has(id)}
                          onChange={(e) => setChecked(id, e.target.checked)}
                          slotProps={{ input: { 'aria-label': `Select ${rowLabel(row)}` } }}
                        />
                      </TableCell>
                    )}
                    {visibleColumns.map((c, i) => (
                      <TableCell
                        key={c.id}
                        align={c.align}
                        sx={{ typography: 'body2', bgcolor: 'inherit', ...frozenSx(i) }}
                      >
                        {c.render(row)}
                      </TableCell>
                    ))}
                    {rowActions && (
                      <TableCell
                        className="row-actions"
                        align="right"
                        sx={{ whiteSpace: 'nowrap', displayPrint: 'none', ...(!fit && rowActionsSx) }}
                      >
                        {rowActions.render(row)}
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
              {pageRows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={visibleColumns.length + (rowActions ? 1 : 0) + (checkable ? 1 : 0)}
                    sx={{ py: 6, textAlign: 'center' }}
                  >
                    <Typography color="textSecondary">{emptyText}</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
            {hasTotals && visible.length > 0 && (
              <TableFooter>
                {/* Darker than the page behind the card, so the row doesn't look like a gap in it. */}
                <TableRow sx={{ bgcolor: 'st.total' }}>
                  {checkable && <TableCell padding="checkbox" sx={checkboxSx} />}
                  {visibleColumns.map((c, i) => (
                    <TableCell
                      key={c.id}
                      align={c.align}
                      sx={{
                        typography: 'body2',
                        fontWeight: 600,
                        color: 'text.primary',
                        bgcolor: 'inherit',
                        py: 1.5,
                        ...frozenSx(i),
                      }}
                    >
                      {i === 0 && !c.total ? 'Total' : c.total?.(visible)}
                    </TableCell>
                  ))}
                  {rowActions && <TableCell sx={{ displayPrint: 'none' }} />}
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </TableContainer>
      )}

      <Box
        sx={{
          display: 'flex',
          displayPrint: 'none',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 1,
        }}
      >
        {above ? (
          // The bar over the rows shows the count; this tells a screen reader when it changes.
          <Box role="status" sx={visuallyHiddenSx}>
            {selected.size > 0 && `${selected.size} ${label.toLowerCase()} selected`}
          </Box>
        ) : (
          <>
            <Typography variant="body2" role="status" sx={{ pl: selected.size > 0 ? 2 : 0 }}>
              {selected.size > 0 && `${selected.size} selected`}
            </Typography>
            {selected.size > 0 && (
              <Button color="info" size="small" onClick={() => setSelected(new Set())}>
                Clear Selection
              </Button>
            )}
          </>
        )}
        {preview !== undefined && visible.length > preview && (
          <Button
            color="info"
            size="small"
            sx={{ ml: 'auto', mr: 1, my: 1 }}
            onClick={() => setShowingAll(!showingAll)}
          >
            {showingAll ? 'Show Fewer' : `Show All (${formatNumber(visible.length)})`}
          </Button>
        )}
        {pages && (
          <TablePagination
            component="div"
            sx={{
              ml: 'auto',
              maxWidth: '100%',
              // On a phone "Show 10" and "Showing 1 to 10 of 54 entries" wrap instead of being cut off.
              '& .MuiTablePagination-toolbar': {
                flexWrap: 'wrap',
                justifyContent: 'flex-end',
                pl: { xs: 1 },
              },
            }}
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
      </Box>
      {tableId && (
        <>
          <ManageColumnsPanel
            open={managingColumns}
            labels={Object.fromEntries(columns.map((c) => [c.id, c.label]))}
            settings={settings}
            defaults={defaultSettings(columns)}
            onApply={save}
            onClose={() => setManagingColumns(false)}
          />
          <Snackbar
            open={downloaded !== null}
            autoHideDuration={4000}
            onClose={() => setDownloaded(null)}
            message={downloaded}
          />
        </>
      )}
    </Card>
  )

  if (tools !== 'above') return card
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, ...(fillHeight && fillSx) }}>
      {toolbar}
      {card}
    </Box>
  )
}
