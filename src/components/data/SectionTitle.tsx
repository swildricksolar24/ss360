import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { textStyle } from '../../theme'

export interface SectionTitleProps {
  title: string
  /** Muted text after the title, e.g. a count or "today". */
  aside?: ReactNode
  /** One line of help under the title. */
  help?: ReactNode
  id?: string
}

/** Round 12 section heading: Montserrat h2, a muted note beside it, help text under it. */
export function SectionTitle({ title, aside, help, id }: SectionTitleProps) {
  return (
    <Box>
      <Typography
        id={id}
        variant="h2"
        sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 1 }}
      >
        {title}
        {aside !== undefined && (
          <Box component="span" sx={{ ...textStyle.small, fontWeight: 500, color: 'text.secondary' }}>
            {aside}
          </Box>
        )}
      </Typography>
      {help && (
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25 }}>
          {help}
        </Typography>
      )}
    </Box>
  )
}
