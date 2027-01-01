import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Tooltip from '@mui/material/Tooltip'
import { useId, useState } from 'react'
import type { MainService } from '../../api/types'
import { ListRow, RowList } from '../../components/data'

export interface PowerOutputProps {
  /** In amps, worked out from the inverter. Null until there are panels. */
  output: number | null
  /** The most the main panel can take, in amps. */
  max: number
}

const isOver = ({ output, max }: PowerOutputProps) => output !== null && output > max
/** 1A until there are panels to work it out from. */
const outputAmps = (output: number | null) => `${output ?? 1}A`

/** The breaker the system needs, on a button that opens what it goes by. Orange when it's over the limit. */
export function PowerOutputButton({ output, max, onClick }: PowerOutputProps & { onClick: () => void }) {
  const over = isOver({ output, max })
  const label = `Power Output ${outputAmps(output)}`
  return (
    // Color alone can't say why it's orange.
    <Tooltip title={over ? 'Over the limit' : ''}>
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

/** The two figures the button goes by. */
export function PowerOutputRows({ output, max }: PowerOutputProps) {
  return (
    <RowList label="Backfeed">
      <ListRow compact detail="Max Backfeed" end={<b>{max}A</b>} />
      <ListRow
        compact
        detail="Power Output (Nearest Backfeed Breaker)"
        end={
          <Box component="b" sx={{ color: isOver({ output, max }) ? 'warning.main' : undefined }}>
            {outputAmps(output)}
          </Box>
        }
      />
    </RowList>
  )
}

/** The same button on a proposal that can't change. Its window is only to read. */
export function SavedPowerOutput({ panel, ...figures }: PowerOutputProps & { panel: MainService }) {
  const [open, setOpen] = useState(false)
  const titleId = useId()
  const close = () => setOpen(false)
  return (
    <>
      <PowerOutputButton {...figures} onClick={() => setOpen(true)} />
      <Dialog open={open} onClose={close} aria-labelledby={titleId} fullWidth maxWidth="xs">
        <DialogTitle id={titleId}>Power Output</DialogTitle>
        <DialogContent>
          <RowList label="Main Panel">
            <ListRow compact detail="Main Service Panel (MSP) Rating" end={`${panel.serviceRating}A`} />
            <ListRow compact detail="Main Breaker" end={`${panel.mainBreaker}A`} />
            <ListRow compact detail="Busbar Rating" end={`${panel.busbarRating}A`} />
          </RowList>
          <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
            <PowerOutputRows {...figures} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={close}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
