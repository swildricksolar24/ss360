import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { textStyle } from '../../theme'

export interface FactGridProps {
  label: string
  facts: [term: string, value: ReactNode][]
}

/** Short facts side by side, as many as fit. Two across on phones. */
export function FactGrid({ label, facts }: FactGridProps) {
  return (
    <Box
      component="dl"
      aria-label={label}
      sx={{
        m: 0,
        display: 'grid',
        gap: 2,
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          sm: 'repeat(auto-fill, minmax(150px, 1fr))',
        },
        // A long status wraps inside its chip instead of running into the next fact.
        '& dd > span': { maxWidth: '100%', whiteSpace: 'normal' },
      }}
    >
      {facts.map(([term, value]) => (
        <Box key={term} sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary', mb: 0.25 }}>
            {term}
          </Box>
          <Box component="dd" sx={{ m: 0, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
            {value}
          </Box>
        </Box>
      ))}
    </Box>
  )
}
