import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import { ActionBar } from '../../components/form'
import { layout } from '../../theme'

export interface RecordFooterProps {
  /** For screen readers, e.g. "Proposal actions". */
  label: string
  /** Before the facts, e.g. a button. On phones too. */
  start?: ReactNode
  /** Which record this is, on the left. Phones have only the buttons. */
  facts: [term: string, value: string][]
  factsLabel: string
  /** The list it was opened from. */
  backTo: string
  backLabel?: string
  /** From left to right, the main one last. */
  children: ReactNode
}

/** The live portal's bar at the bottom of a proposal or order, in sight while the page scrolls. */
export function RecordFooter({
  label,
  start,
  facts,
  factsLabel,
  backTo,
  backLabel = 'Back',
  children,
}: RecordFooterProps) {
  return (
    <ActionBar label={label}>
      <Box sx={{ containerType: 'inline-size' }}>
        <Box
          sx={{
            px: { xs: 1, sm: 3 },
            py: { xs: 1, sm: 1.5 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            // The details go on a line of their own when they don't fit beside the buttons.
            flexWrap: { xs: 'wrap', [`@${layout.proposalThreeColumns}`]: 'nowrap' },
            columnGap: 2,
            rowGap: 1,
          }}
        >
          {start}
          <Box
            component="dl"
            aria-label={factsLabel}
            sx={{
              m: 0,
              flex: { xs: '1 1 100%', [`@${layout.proposalThreeColumns}`]: '1 1 0' },
              minWidth: 0,
              display: { xs: 'none', [`@${layout.proposalTwoColumns}`]: 'flex' },
              flexWrap: 'wrap',
              columnGap: 2,
              typography: 'body2',
              '& > div': { display: 'flex', gap: 0.5, whiteSpace: 'nowrap' },
              '& dt': { color: 'text.secondary' },
              '& dd': { m: 0, fontWeight: 600 },
            }}
          >
            {facts.map(([term, value]) => (
              <div key={term}>
                <dt>{term}:</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </Box>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: 1,
              // Two rows at most on phones.
              '& .MuiButton-root': { px: { xs: 1, sm: 2 } },
            }}
          >
            <Button variant="outlined" component={RouterLink} to={backTo}>
              {backLabel}
            </Button>
            {children}
          </Box>
        </Box>
      </Box>
    </ActionBar>
  )
}
