import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import CloseIcon from '@mui/icons-material/Close'
import FilterListIcon from '@mui/icons-material/FilterList'
import SwapVertIcon from '@mui/icons-material/SwapVert'
import TableRowsIcon from '@mui/icons-material/TableRowsOutlined'
import ViewAgendaIcon from '@mui/icons-material/ViewAgendaOutlined'
import Badge from '@mui/material/Badge'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Popover from '@mui/material/Popover'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { layout, radius, size, textStyle, touch } from '../../theme'
import {
  applyFilters,
  choiceOf,
  customRangeLabel,
  filtersInUse,
  isChoice,
  noFilters,
  pickValue,
  rangeOf,
  type FilterState,
  type TableFilter,
} from './tableFilters'
import { inRange } from './dateRange'

/*
 * The tools over a table, from House Cue: a Filter button and a Sort button, each opening a small
 * box of chips; in use, each turns green with a mark and an × that takes it off. Used by <DataTable tools="above">.
 */

/** The green mark on a tool that is in use: how many filters, or which way it sorts. */
function Marker({ children }: { children: ReactNode }) {
  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        ml: 1,
        px: 0.75,
        minWidth: textStyle.chip.lineHeight,
        height: textStyle.chip.lineHeight,
        borderRadius: radius.pill,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        ...textStyle.chip,
        '& svg': { fontSize: textStyle.chip.fontSize },
      }}
    >
      {children}
    </Box>
  )
}

/**
 * A tool button: words and an icon on a laptop, just the icon (with a tooltip) on a tablet or phone.
 * In use, it turns green with a `marker` (a count or an arrow) and an × beside it that takes it off.
 */
export function ToolButton({
  label,
  name = label,
  icon,
  marker,
  dot = false,
  compact,
  onClick,
  onClear,
  clearLabel,
  ...aria
}: {
  label: string
  /** The accessible name, when it says more than the words, e.g. "Filter, 2 in use". */
  name?: string
  icon: ReactNode
  /** Shown when in use, e.g. 2, or an arrow. */
  marker?: ReactNode
  /** On a tablet or phone, a dot instead of the marker (for an arrow, which won't fit a badge). */
  dot?: boolean
  compact: boolean
  onClick: (event: MouseEvent<HTMLElement>) => void
  /** With a marker: the ×, and what it is called, e.g. "Clear Filters". */
  onClear?: () => void
  clearLabel?: string
  id?: string
  'aria-haspopup'?: 'dialog' | 'menu'
  'aria-expanded'?: boolean
  'aria-controls'?: string
}) {
  const main = useRef<HTMLButtonElement>(null)
  const inUse = marker !== undefined && marker !== null
  const clearable = inUse && onClear !== undefined
  // Joined to the × when it shows, as one control.
  const joined = clearable ? { borderTopRightRadius: 0, borderBottomRightRadius: 0 } : {}
  const active = inUse ? { bgcolor: 'st.accentBg', borderColor: 'st.accentLine' } : {}

  const button = compact ? (
    <Tooltip title={label}>
      <IconButton
        ref={main}
        aria-label={name}
        onClick={onClick}
        {...aria}
        sx={{
          border: 1,
          borderColor: 'st.line',
          bgcolor: 'st.surface',
          width: size.control,
          height: size.control,
          [touch]: { width: size.touchControl, height: size.touchControl },
          flex: 'none',
          ...active,
          ...joined,
        }}
      >
        <Badge
          badgeContent={dot ? undefined : marker}
          variant={dot && inUse ? 'dot' : 'standard'}
          color="primary"
        >
          {icon}
        </Badge>
      </IconButton>
    </Tooltip>
  ) : (
    <Button
      ref={main}
      variant="outlined"
      startIcon={icon}
      aria-label={name}
      onClick={onClick}
      {...aria}
      sx={{ flex: 'none', ...active, ...joined }}
    >
      {label}
      {inUse && <Marker>{marker}</Marker>}
    </Button>
  )
  // Always in the same wrapper, so the button (the anchor of its box) stays put when the × comes and goes.
  return (
    <Box sx={{ display: 'inline-flex', flex: 'none' }}>
      {button}
      {clearable && (
        <Tooltip title={clearLabel}>
          <IconButton
            aria-label={clearLabel}
            onClick={() => {
              onClear()
              // The × leaves with what it took off, so focus goes back to the tool.
              main.current?.focus()
            }}
            sx={{
              width: size.controlSmall,
              height: size.control,
              [touch]: { height: size.touchControl },
              border: 1,
              borderLeft: 0,
              borderColor: 'st.accentLine',
              bgcolor: 'st.accentBg',
              borderRadius: `0 ${radius.control}px ${radius.control}px 0`,
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  )
}

/** A heading over one group of chips in a tool's box. */
function GroupHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Typography id={id} sx={{ ...textStyle.label, color: 'text.secondary', mb: 1 }}>
      {children}
    </Typography>
  )
}

/** One chip in a tool's box: green when picked, with how many rows it would show. */
function ChoiceChip({
  label,
  count,
  on,
  onClick,
}: {
  label: string
  count?: number
  on: boolean
  onClick: () => void
}) {
  return (
    <Chip
      clickable
      aria-pressed={on}
      color={on ? 'primary' : 'default'}
      variant={on ? 'filled' : 'outlined'}
      onClick={onClick}
      label={
        <>
          {label}
          {count !== undefined && (
            <>
              {' '}
              <Box component="span" sx={{ ml: 0.5, opacity: on ? 1 : 0.75 }}>
                {count}
              </Box>
            </>
          )}
        </>
      }
    />
  )
}

/** A labelled group of chips. */
function ChipGroup({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <Box role="group" aria-labelledby={id}>
      <GroupHeading id={id}>{label}</GroupHeading>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{children}</Box>
    </Box>
  )
}

const popoverPaper = (label: string) => ({
  role: 'dialog',
  'aria-label': label,
  sx: { mt: 1, p: 1.5, width: layout.tablePopoverWidth, maxWidth: 'calc(100vw - 32px)' },
})

export interface FilterToolProps<T> {
  /** What the rows are, e.g. "Accounts". */
  label: string
  filters: TableFilter<T>[]
  rows: T[]
  state: FilterState
  onChange: (state: FilterState) => void
  compact: boolean
}

/** The Filter button and its box: a group of chips per filter, each with how many rows it would show. */
export function FilterTool<T>({ label, filters, rows, state, onChange, compact }: FilterToolProps<T>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const id = useId()
  const count = filtersInUse(filters, state)

  return (
    <>
      <ToolButton
        label="Filter"
        name={count > 0 ? `Filter, ${count} in use` : 'Filter'}
        icon={<FilterListIcon fontSize="small" />}
        marker={count > 0 ? count : undefined}
        compact={compact}
        onClick={(e) => setAnchor(e.currentTarget)}
        onClear={() => onChange(noFilters)}
        clearLabel="Clear Filters"
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
      />
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: popoverPaper(`Filter ${label.toLowerCase()}`) }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {filters.map((f) => {
            // Counted with the other filters applied, so each number is what picking it would show.
            const pool = applyFilters(rows, filters, state, f.id)
            const customOn =
              isChoice(f) && f.customRange !== undefined && choiceOf(f, state) === f.choices.length
            const chips = isChoice(f)
              ? [
                  ...f.choices.map((c, i) => ({
                    label: c.label,
                    on: choiceOf(f, state) === i,
                    count: pool.filter(c.test).length,
                    toggle: () => onChange({ ...state, choices: { ...state.choices, [f.id]: i } }),
                  })),
                  ...(f.customRange
                    ? [
                        {
                          label: customRangeLabel,
                          on: customOn,
                          count: pool.filter((r) => inRange(f.customRange!(r), rangeOf(f, state))).length,
                          toggle: () =>
                            onChange({ ...state, choices: { ...state.choices, [f.id]: f.choices.length } }),
                        },
                      ]
                    : []),
                ]
              : [...new Set([...rows.map((r) => pickValue(f, r)), ...(state.picks[f.id] ?? [])])]
                  .filter((v): v is string => v !== null && v !== f.heldBack)
                  .sort()
                  .concat(f.heldBack ?? [])
                  .map((value) => {
                    const picked = state.picks[f.id] ?? []
                    const on = picked.includes(value)
                    return {
                      label: value,
                      on,
                      count: pool.filter((r) => pickValue(f, r) === value).length,
                      toggle: () =>
                        onChange({
                          ...state,
                          picks: {
                            ...state.picks,
                            [f.id]: on ? picked.filter((v) => v !== value) : [...picked, value],
                          },
                        }),
                    }
                  })
            return (
              <Box key={f.id} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <ChipGroup id={`${id}-${f.id}`} label={f.label}>
                  {chips.map((c) => (
                    <ChoiceChip key={c.label} label={c.label} count={c.count} on={c.on} onClick={c.toggle} />
                  ))}
                </ChipGroup>
                {customOn && isChoice(f) && (
                  <Box
                    role="group"
                    aria-label={`${f.label}, ${customRangeLabel.toLowerCase()}`}
                    sx={{ display: 'flex', gap: 1 }}
                  >
                    {(['from', 'to'] as const).map((end) => (
                      <TextField
                        key={end}
                        type="date"
                        size="small"
                        label={end === 'from' ? 'From' : 'To'}
                        value={rangeOf(f, state)[end]}
                        onChange={(e) =>
                          onChange({
                            ...state,
                            ranges: {
                              ...state.ranges,
                              [f.id]: { ...rangeOf(f, state), [end]: e.target.value },
                            },
                          })
                        }
                        slotProps={{ inputLabel: { shrink: true } }}
                        sx={{ flex: 1, minWidth: 0 }}
                      />
                    ))}
                  </Box>
                )}
              </Box>
            )
          })}
        </Box>
        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Button variant="outlined" disabled={count === 0} onClick={() => onChange(noFilters)}>
            Clear All
          </Button>
          <Button variant="contained" onClick={() => setAnchor(null)}>
            Done
          </Button>
        </Box>
      </Popover>
    </>
  )
}

type Sort = { columnId: string; direction: 'asc' | 'desc' }

export interface SortToolProps {
  label: string
  /** The columns that can be sorted, and how their two orders read. */
  columns: { id: string; label: string; orders: [string, string] }[]
  sort: Sort | null
  /** The list's own order: Sort shows as in use, with an ×, only once it is changed. */
  initial: Sort | null
  onChange: (sort: Sort | null) => void
  compact: boolean
}

/** The Sort button and its box, as in House Cue: a chip per column, then chips for the order. */
export function SortTool({ label, columns, sort, initial, onChange, compact }: SortToolProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const id = useId()
  const current = columns.find((c) => c.id === sort?.columnId)
  const direction = sort?.direction ?? 'asc'
  const order = current?.orders[direction === 'asc' ? 0 : 1]
  const changed =
    sort?.columnId !== initial?.columnId || (sort !== null && sort.direction !== initial?.direction)

  return (
    <>
      <ToolButton
        label="Sort"
        name={current ? `Sort, by ${current.label}, ${order}` : 'Sort'}
        icon={<SwapVertIcon fontSize="small" />}
        marker={
          changed && current ? direction === 'asc' ? <ArrowUpwardIcon /> : <ArrowDownwardIcon /> : undefined
        }
        dot
        compact={compact}
        onClick={(e) => setAnchor(e.currentTarget)}
        onClear={() => onChange(initial)}
        clearLabel="Reset Sort"
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
      />
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: popoverPaper(`Sort ${label.toLowerCase()}`) }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <ChipGroup id={`${id}-by`} label="Sort by">
            {columns.map((c) => (
              <ChoiceChip
                key={c.id}
                label={c.label}
                on={c.id === current?.id}
                // A date starts newest first, as the lists do; anything else from the top.
                onClick={() =>
                  onChange({ columnId: c.id, direction: c.orders[0] === 'Oldest first' ? 'desc' : 'asc' })
                }
              />
            ))}
          </ChipGroup>
          {current && (
            <ChipGroup id={`${id}-order`} label="Order">
              {(['asc', 'desc'] as const).map((d, i) => (
                <ChoiceChip
                  key={d}
                  label={current.orders[i]}
                  on={direction === d}
                  onClick={() => onChange({ columnId: current.id, direction: d })}
                />
              ))}
            </ChipGroup>
          )}
        </Box>
        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Button variant="outlined" disabled={!changed} onClick={() => onChange(initial)}>
            Reset
          </Button>
          <Button variant="contained" onClick={() => setAnchor(null)}>
            Done
          </Button>
        </Box>
      </Popover>
    </>
  )
}

/**
 * Shown once a window is too narrow for the table: keeps the table (scrolling sideways) or shows the
 * rows as cards. A pressed button: on, it is the card view.
 */
export function ViewToggle({ cards, onChange }: { cards: boolean; onChange: (cards: boolean) => void }) {
  return (
    <Tooltip title={cards ? 'Show as a table' : 'Show as cards'}>
      <IconButton
        aria-label="Card view"
        aria-pressed={cards}
        onClick={() => onChange(!cards)}
        sx={{
          border: 1,
          borderColor: cards ? 'st.accentLine' : 'st.line',
          bgcolor: cards ? 'st.accentBg' : 'st.surface',
          width: size.control,
          height: size.control,
          [touch]: { width: size.touchControl, height: size.touchControl },
          flex: 'none',
        }}
      >
        {cards ? <TableRowsIcon fontSize="small" /> : <ViewAgendaIcon fontSize="small" />}
      </IconButton>
    </Tooltip>
  )
}
