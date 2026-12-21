import Box from '@mui/material/Box'
import type { SxProps, Theme } from '@mui/material/styles'
import type { ReactNode } from 'react'
import { radius } from '../../theme'

/** Round 12 list box: a white card whose rows are split by thin lines. */
export function ListBox({
  label,
  children,
  sx,
}: {
  label?: string
  children: ReactNode
  sx?: SxProps<Theme>
}) {
  return (
    <Box
      component="ul"
      aria-label={label}
      sx={[
        {
          listStyle: 'none',
          m: 0,
          px: 2,
          py: 0.25,
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'divider',
          borderRadius: `${radius.card}px`,
          '& > li + li': { borderTop: 1, borderColor: 'divider' },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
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
}

/** One row in a ListBox. */
export function ListRow({ title, detail, lead, end, dense = false }: ListRowProps) {
  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 1.5,
        minHeight: dense ? 48 : 60,
        py: 1.5,
      }}
    >
      {lead}
      <Box sx={{ flex: '1 1 220px', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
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
