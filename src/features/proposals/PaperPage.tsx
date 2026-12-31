import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { layout, radius } from '../../theme'

/** A sheet of paper. It's white in dark mode too: it's what the customer gets. */
export function PaperPage({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box
      component="article"
      aria-label={label}
      className="light"
      sx={{
        containerType: 'inline-size',
        maxWidth: layout.paperWidth,
        mx: 'auto',
        overflow: 'hidden',
        bgcolor: 'background.paper',
        color: 'text.primary',
        border: 1,
        borderColor: 'divider',
        borderRadius: `${radius.card}px`,
        // Browsers leave colored areas out of a print unless told not to.
        printColorAdjust: 'exact',
        '@media print': { maxWidth: 'none', border: 0, borderRadius: 0 },
      }}
    >
      {children}
    </Box>
  )
}

export interface PaperSectionProps {
  title: string
  /** 3 in a window, 2 on a page of its own. */
  level?: 2 | 3
  children: ReactNode
}

export function PaperSection({ title, level = 3, children }: PaperSectionProps) {
  return (
    <Box
      component="section"
      aria-label={title}
      sx={{ px: paperPad, py: 3, borderTop: 1, borderColor: 'divider', display: 'grid', gap: 2 }}
    >
      <Typography variant="h2" component={level === 2 ? 'h2' : 'h3'} sx={{ breakAfter: 'avoid' }}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}

export const paperPad = { xs: 2, sm: 5 }

/** Names and values, side by side where there's room. Those without a value are left out. */
export function PaperFacts({ facts }: { facts: [name: string, value: string | null | false][] }) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        columnGap: 4,
        gridTemplateColumns: 'minmax(0, 1fr)',
        '@container (min-width: 560px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
      }}
    >
      {facts.map(
        ([name, value]) =>
          value && (
            <Box
              key={name}
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 2,
                py: 1,
                borderBottom: 1,
                borderColor: 'divider',
                breakInside: 'avoid',
              }}
            >
              <Typography component="dt" variant="body2" color="textSecondary">
                {name}
              </Typography>
              <Typography component="dd" variant="subtitle2" sx={{ m: 0, textAlign: 'right' }}>
                {value}
              </Typography>
            </Box>
          ),
      )}
    </Box>
  )
}
