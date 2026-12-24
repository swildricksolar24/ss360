import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { textStyle } from '../theme'

export interface MenuGroupProps {
  heading?: string
  /** Icons only: a short line takes the heading's place. */
  folded: boolean
  /** Nothing is above it, so it needs no line. */
  first?: boolean
  children: ReactNode
}

/** A few menu items that belong together, under a small heading. */
export function MenuGroup({ heading, folded, first, children }: MenuGroupProps) {
  return (
    <Box
      role={heading ? 'group' : undefined}
      aria-label={heading}
      sx={{ display: 'flex', flexDirection: 'column', gap: 0.25, flexShrink: 0 }}
    >
      {heading &&
        (folded ? (
          !first && (
            <Box aria-hidden sx={{ width: 24, mx: 'auto', my: 0.75, borderTop: 1, borderColor: 'divider' }} />
          )
        ) : (
          <Box
            aria-hidden
            sx={{
              ...textStyle.menuHeading,
              color: 'text.secondary',
              px: 1.25,
              pt: 1.5,
              pb: 0.5,
              whiteSpace: 'nowrap',
            }}
          >
            {heading}
          </Box>
        ))}
      {children}
    </Box>
  )
}
