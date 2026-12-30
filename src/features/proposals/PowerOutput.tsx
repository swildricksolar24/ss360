import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { StatusChip } from '../../components/data'

export interface PowerOutputProps {
  /** In amps, worked out from the inverter. Null until there are panels. */
  output: number | null
  /** The most the main panel can take, in amps. */
  max: number
}

const isOver = ({ output, max }: PowerOutputProps) => output !== null && output > max
/** 1A until there are panels to work it out from. */
export const outputAmps = (output: number | null) => `${output ?? 1}A`

/** The breaker the system needs, on a button that opens what it goes by. Orange when the panel can't take it. */
export function PowerOutputButton({ output, max, onClick }: PowerOutputProps & { onClick: () => void }) {
  const over = isOver({ output, max })
  const label = `Power Output ${outputAmps(output)}`
  return (
    // Color alone can't say why it's orange.
    <Tooltip title={over ? `Over the ${max}A the main panel can take` : ''}>
      <Button
        size="small"
        variant="outlined"
        onClick={onClick}
        aria-label={over ? `${label}, over the limit` : label}
        sx={over ? { color: 'warning.main', borderColor: 'warning.main' } : undefined}
      >
        {label}
      </Button>
    </Tooltip>
  )
}

/** Whether the main panel can take the system, and what to do when it can't. */
export function PowerOutputFit({ output, max }: PowerOutputProps) {
  const over = isOver({ output, max })
  return (
    <Box role="status" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
      {output !== null && (
        <StatusChip label={over ? 'Over the Limit' : 'Fits'} tone={over ? 'warning' : 'success'} />
      )}
      <Typography variant="body2" color="textSecondary" sx={{ flex: '1 1 200px' }}>
        {output === null
          ? 'Power Output is worked out once the system has panels.'
          : over
            ? `The main panel can take ${max}A. Add main service work, such as a tap or an upgrade.`
            : `The main panel can take ${max}A.`}
      </Typography>
    </Box>
  )
}

/** The same on a proposal that can't change. */
export function PowerOutputLine(props: PowerOutputProps) {
  return (
    <Box sx={{ display: 'grid', gap: 0.5 }}>
      <Typography variant="subtitle2">Power Output {outputAmps(props.output)}</Typography>
      <PowerOutputFit {...props} />
    </Box>
  )
}
