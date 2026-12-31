import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

export interface FactsProps {
  facts: [term: string, value: string][]
  /** Says why there's nothing to type in. */
  note?: string
}

/** Answers that can be seen but not changed. */
export function Facts({ facts, note = "These can't be changed here." }: FactsProps) {
  return (
    <Box>
      <Box
        component="dl"
        sx={{
          m: 0,
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
        }}
      >
        {facts.map(([term, value]) => (
          <Box key={term} sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography component="dt" variant="body2" color="textSecondary">
              {term}
            </Typography>
            <Typography component="dd" sx={{ m: 0 }}>
              {value}
            </Typography>
          </Box>
        ))}
      </Box>
      <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
        {note}
      </Typography>
    </Box>
  )
}
