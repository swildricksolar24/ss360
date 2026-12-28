import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import Typography from '@mui/material/Typography'
import type { MouseEvent, ReactNode, Ref } from 'react'
import { layout, radius, textStyle } from '../../theme'
import type { Column } from './DataTable'

export interface CardListProps<T> {
  /** What the rows are, e.g. "Accounts". */
  label: string
  rows: T[]
  columns: Column<T>[]
  getRowId: (row: T) => string
  rowLabel: (row: T) => string
  selected: ReadonlySet<string>
  onCheck: (id: string, checked: boolean) => void
  /** The checkbox over the cards that checks every row shown, when the list has one. */
  selectAll?: {
    checked: boolean
    indeterminate: boolean
    disabled: boolean
    onChange: (checked: boolean) => void
    ref: Ref<HTMLInputElement>
  }
  rowActions?: (row: T) => ReactNode
  /** A click on a card that isn't on one of its controls opens its record. */
  onOpen?: (event: MouseEvent<HTMLElement>) => void
  emptyText: string
}

/**
 * A list's rows as cards, for a window too narrow for its table: the first column (the record's
 * number) as the card's title, and every other shown column as a line under it.
 */
export function CardList<T>({
  label,
  rows,
  columns,
  getRowId,
  rowLabel,
  selected,
  onCheck,
  selectAll,
  rowActions,
  onOpen,
  emptyText,
}: CardListProps<T>) {
  const [first, ...rest] = columns
  return (
    <Box>
      {selectAll && (
        // Stays at the top of the cards while they scroll, as a table's column headings do.
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 1,
            px: 1.5,
            py: 0.5,
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <FormControlLabel
            sx={{ ml: 0 }}
            label="Select all"
            control={
              <Checkbox
                size="small"
                checked={selectAll.checked}
                indeterminate={selectAll.indeterminate}
                disabled={selectAll.disabled}
                onChange={(e) => selectAll.onChange(e.target.checked)}
                slotProps={{
                  input: { 'aria-label': `Select all ${label.toLowerCase()}`, ref: selectAll.ref },
                }}
              />
            }
          />
        </Box>
      )}
      {rows.length === 0 ? (
        <Typography color="textSecondary" sx={{ py: 6, textAlign: 'center' }}>
          {emptyText}
        </Typography>
      ) : (
        <Box
          role="list"
          aria-label={label}
          sx={{
            display: 'grid',
            gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${layout.recordCardMinWidth}px), 1fr))`,
            gap: 1.5,
            p: 1.5,
          }}
        >
          {rows.map((row) => {
            const id = getRowId(row)
            const checked = selected.has(id)
            return (
              <Box
                key={id}
                role="listitem"
                onClick={onOpen}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                  p: 1.5,
                  border: 1,
                  borderColor: checked ? 'st.accentLine' : 'st.line',
                  borderRadius: `${radius.card}px`,
                  bgcolor: checked ? 'st.selected' : 'background.paper',
                  cursor: onOpen ? 'pointer' : undefined,
                  '&:hover': onOpen ? { borderColor: 'st.accentLine' } : undefined,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Checkbox
                    size="small"
                    checked={checked}
                    onChange={(e) => onCheck(id, e.target.checked)}
                    slotProps={{ input: { 'aria-label': `Select ${rowLabel(row)}` } }}
                    sx={{ ml: -0.75 }}
                  />
                  <Box sx={{ flex: 1, minWidth: 0, ...textStyle.bodyStrong }}>{first?.render(row)}</Box>
                  {rowActions && (
                    <Box className="row-actions" sx={{ flex: 'none' }}>
                      {rowActions(row)}
                    </Box>
                  )}
                </Box>
                <Box
                  component="dl"
                  sx={{
                    m: 0,
                    display: 'grid',
                    gridTemplateColumns: 'auto 1fr',
                    columnGap: 1.5,
                    rowGap: 0.5,
                    alignItems: 'baseline',
                    '& dt': { ...textStyle.small, color: 'text.secondary' },
                    '& dd': { m: 0, ...textStyle.small, minWidth: 0, overflowWrap: 'anywhere' },
                  }}
                >
                  {rest.map((c) => (
                    <Box key={c.id} sx={{ display: 'contents' }}>
                      <dt>{c.label}</dt>
                      <dd>{c.render(row)}</dd>
                    </Box>
                  ))}
                </Box>
              </Box>
            )
          })}
        </Box>
      )}
    </Box>
  )
}
