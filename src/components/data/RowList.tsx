import Box from '@mui/material/Box'
import { useId, type ReactNode } from 'react'
import { textStyle } from '../../theme'

export interface RowListProps {
  label: string
  /** Shows the label above the rows. Otherwise only screen readers get it. */
  showLabel?: boolean
  children: ReactNode
}

/** Rows split by thin lines, for use inside a card. */
export function RowList({ label, showLabel = false, children }: RowListProps) {
  const id = useId()
  return (
    <Box>
      {showLabel && (
        <Box component="h3" id={id} sx={{ ...textStyle.label, m: 0, mt: 1 }}>
          {label}
        </Box>
      )}
      <Box
        component="ul"
        aria-label={showLabel ? undefined : label}
        aria-labelledby={showLabel ? id : undefined}
        sx={{ listStyle: 'none', m: 0, p: 0, '& > li + li': { borderTop: 1, borderColor: 'divider' } }}
      >
        {children}
      </Box>
    </Box>
  )
}

export interface ListRowProps {
  /** Bold first line. Leave out for a plain one-line row. */
  title?: ReactNode
  /** Second line, or the row's only text when there is no title. */
  detail?: ReactNode
  /** Something before the text, e.g. a time. */
  lead?: ReactNode
  /** Chips and buttons on the right. */
  end?: ReactNode
  dense?: boolean
  /** A short label and value that stay on one line, for long lists of figures. */
  compact?: boolean
}

/** One row in a RowList. */
export function ListRow({ title, detail, lead, end, dense = false, compact = false }: ListRowProps) {
  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: compact ? 'nowrap' : 'wrap',
        gap: 1.5,
        minHeight: compact ? undefined : dense ? 48 : 60,
        py: compact ? 0.75 : 1.5,
      }}
    >
      {lead}
      <Box sx={{ flex: compact ? 1 : '1 1 220px', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {title && (
          <Box component="span" sx={{ typography: 'h3' }}>
            {title}
          </Box>
        )}
        {detail && (
          <Box
            component="span"
            sx={{ typography: title ? 'body2' : 'body1', color: title ? 'text.secondary' : 'text.primary' }}
          >
            {detail}
          </Box>
        )}
      </Box>
      {end && <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>{end}</Box>}
    </Box>
  )
}
