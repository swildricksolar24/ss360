import CheckCircle from '@mui/icons-material/CheckCircle'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { Acknowledgement, ProposalPlan } from '../../api/types'
import { formatDate } from '../../lib/format'
import { acknowledgementGroups } from './acknowledgements'

export interface OrderAcknowledgementProps {
  plan: ProposalPlan | undefined
  /** Who agreed to it, once the order is in. */
  saved?: Acknowledgement | null
}

/** What approval takes. The dealer agrees to all of it at once, by submitting the order. */
export function OrderAcknowledgement({ plan, saved }: OrderAcknowledgementProps) {
  return (
    <>
      {acknowledgementGroups(plan).map((group) => (
        <Box key={group.title} sx={{ display: 'flex', gap: 1 }}>
          {saved && <CheckCircle titleAccess="Acknowledged" color="secondary" fontSize="small" />}
          <Box sx={{ display: 'grid', gap: 0.25, minWidth: 0 }}>
            <Typography variant="h3">{group.title}</Typography>
            {group.statements.map(({ text, points }) => (
              <Box key={text}>
                {text}
                {points && (
                  <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                    {points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </Box>
                )}
              </Box>
            ))}
          </Box>
        </Box>
      ))}
      {saved && (
        <Typography variant="body2" color="textSecondary">
          Acknowledged by {saved.by}, {formatDate(saved.on)}
        </Typography>
      )}
    </>
  )
}
