import Box from '@mui/material/Box'
import { radius, textStyle } from '../../theme'

/** The proposal's main figures. Stays in view on wide screens while the form scrolls. */
export function ProposalSummary({ figures }: { figures: [label: string, value: string][] }) {
  return (
    <Box
      component="dl"
      aria-label="Proposal summary"
      sx={{
        m: 0,
        px: { xs: 2, sm: 3 },
        py: 1.5,
        position: { md: 'sticky' },
        // Right under the top bar, over the page's own 24px of space there.
        top: { md: -24 },
        zIndex: 2,
        display: 'grid',
        gap: 2,
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          md: `repeat(${figures.length}, minmax(0, 1fr))`,
        },
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        borderRadius: `${radius.card}px`,
      }}
    >
      {figures.map(([label, value]) => (
        <div key={label}>
          <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
            {label}
          </Box>
          <Box component="dd" sx={{ m: 0, typography: 'h3', fontVariantNumeric: 'tabular-nums' }}>
            {value}
          </Box>
        </div>
      ))}
    </Box>
  )
}
