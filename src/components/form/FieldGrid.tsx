import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

export interface FieldGridProps {
  children: ReactNode
  /** Most columns to use on wide screens. Default 3. 4 is for short fields only, e.g. numbers. */
  columns?: 1 | 2 | 3 | 4
}

/** The 0 keeps wide content, like a table, from stretching its column past the screen. */
const repeat = (n: number) => `repeat(${n}, minmax(0, 1fr))`

/**
 * Lays fields out in 1 column on phones, 2 from the `sm` breakpoint (600px) and 3 from `lg`
 * (1200px), capped by `columns`. Fields take one cell; give them `span={2}` or `span="full"`
 * to take more.
 */
export function FieldGrid({ children, columns = 3 }: FieldGridProps) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: repeat(1),
          sm: repeat(Math.min(columns, 2)),
          lg: repeat(columns),
        },
        columnGap: { xs: 2, sm: 3 },
        rowGap: { xs: 2, sm: 2.5 },
        alignItems: 'start',
      }}
    >
      {children}
    </Box>
  )
}
