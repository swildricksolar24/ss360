import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { StatusChip } from '../../components/data'

export interface PowerOutputProps {
  /** In amps. Null until there are panels. */
  output: number | null
  /** The most the main panel can take, in amps. */
  max: number
  /** Opens the ratings it goes by. Left out when they can't change. */
  onCheck?: () => void
}

/** Main Service's first line: the breaker the system needs, and whether the main panel can take it. */
export function PowerOutput({ output, max, onCheck }: PowerOutputProps) {
  const over = output !== null && output > max
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <Typography>
          Power Output: <b>{output === null ? '--' : `${output} AMP`}</b>
        </Typography>
        {output !== null && (
          <StatusChip label={over ? 'Over the Limit' : 'Fits'} tone={over ? 'warning' : 'success'} />
        )}
        {onCheck && (
          <Button size="small" variant="outlined" onClick={onCheck}>
            Backfeed Breaker
          </Button>
        )}
      </Box>
      <Typography variant="body2" color="textSecondary">
        {output === null
          ? 'Shows once the system has panels.'
          : over
            ? `The main panel can take ${max} AMP. Add main service work, such as a tap or an upgrade.`
            : `The main panel can take ${max} AMP.`}
      </Typography>
    </Box>
  )
}
