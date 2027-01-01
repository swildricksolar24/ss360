import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { textStyle } from '../../theme'

export interface FactGridProps {
  label: string
  facts: [term: string, value: ReactNode][]
  /** Other columns than as many as fit, e.g. to line up with the cards around it. */
  columns?: Record<string, object>
}

/** Short facts side by side, as many as fit. Two across on phones. */
export function FactGrid({ label, facts, columns }: FactGridProps) {
  return (
    <Box
      component="dl"
      aria-label={label}
      sx={{
        m: 0,
        display: 'grid',
        gap: 1.5,
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          sm: 'repeat(auto-fill, minmax(150px, 1fr))',
        },
        // A long status wraps inside its chip instead of running into the next fact.
        '& dd > span': { maxWidth: '100%', whiteSpace: 'normal' },
        ...columns,
      }}
    >
      {facts.map(([term, value]) => (
        <Box key={term} sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary', mb: 0.25 }}>
            {term}
          </Box>
          <Box component="dd" sx={{ m: 0, fontWeight: 600 }}>
            {value}
          </Box>
        </Box>
      ))}
    </Box>
  )
}
