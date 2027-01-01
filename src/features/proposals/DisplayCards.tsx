import CheckIcon from '@mui/icons-material/Check'
import RemoveIcon from '@mui/icons-material/Remove'
import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import Typography from '@mui/material/Typography'
import { useId } from 'react'
import type { ProposalPart } from '../../api/types'
import { visuallyHiddenSx } from '../../components/form/fieldLayout'
import { layout, radius, textStyle } from '../../theme'
import { proposalParts } from '../settings/proposalParts'

export interface DisplayCardsProps {
  /** The parts the customer sees. */
  value: readonly ProposalPart[]
  /** Left out on a proposal that can't change: its cards only say what is shown. */
  onChange?: (parts: ProposalPart[]) => void
}

/** Proposal Information: a card for each optional part, saying what the customer sees. A click anywhere on one turns it on or off. */
export function DisplayCards({ value, onChange }: DisplayCardsProps) {
  const id = useId()
  return (
    <Box role="group" aria-labelledby={id} sx={{ display: 'grid', gap: 1.5 }}>
      <Typography id={id} variant="body2" color="textSecondary">
        {onChange
          ? 'Pick what the customer sees. Starts from your choices in Settings.'
          : 'What the customer sees.'}
      </Typography>
      <Box
        component={onChange ? 'div' : 'ul'}
        aria-label={onChange ? undefined : 'Proposal Information'}
        sx={gridSx}
      >
        {proposalParts.map((part) => {
          const on = value.includes(part.id)
          return (
            <Box
              key={part.id}
              component={onChange ? 'label' : 'li'}
              sx={{ ...cardSx, ...(onChange && pickableSx), ...(on && cardOnSx) }}
            >
              {onChange ? (
                <Checkbox
                  size="small"
                  checked={on}
                  // In the usual order, whatever order they are turned on in.
                  onChange={() =>
                    onChange(
                      proposalParts.map((p) => p.id).filter((p) => (p === part.id ? !on : value.includes(p))),
                    )
                  }
                  slotProps={{
                    input: { 'aria-label': part.label, 'aria-describedby': `${id}-${part.id}` },
                  }}
                  sx={{ p: 0.25 }}
                />
              ) : on ? (
                <CheckIcon fontSize="small" color="secondary" />
              ) : (
                <RemoveIcon fontSize="small" color="disabled" />
              )}
              <Box component="span" sx={{ minWidth: 0 }}>
                <Box component="span" sx={{ ...textStyle.label, display: 'block' }}>
                  {part.label}
                  {!onChange && (
                    <Box component="span" sx={visuallyHiddenSx}>
                      {on ? ': shown' : ': not shown'}
                    </Box>
                  )}
                </Box>
                <Typography
                  id={`${id}-${part.id}`}
                  component="span"
                  variant="body2"
                  color="textSecondary"
                  sx={{ display: 'block' }}
                >
                  {part.description}
                </Typography>
              </Box>
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}

const gridSx = {
  listStyle: 'none',
  m: 0,
  p: 0,
  display: 'grid',
  gap: 1.5,
  gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${layout.itemCardMinWidth}px), 1fr))`,
} as const
const cardSx = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 1,
  p: 1.5,
  border: 1,
  borderColor: 'divider',
  borderRadius: `${radius.card}px`,
} as const
const pickableSx = { cursor: 'pointer', '&:hover': { borderColor: 'st.accentLine' } } as const
const cardOnSx = { bgcolor: 'st.accentBg', borderColor: 'st.accentLine' } as const
