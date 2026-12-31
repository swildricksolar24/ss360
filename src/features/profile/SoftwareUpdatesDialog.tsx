import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useId } from 'react'
import { useSoftwareUpdates } from '../../api/softwareUpdates'
import { QueryState } from '../../components/data'
import { formatDate } from '../../lib/format'

export interface SoftwareUpdatesDialogProps {
  open: boolean
  onClose: () => void
  /** Called once the window has gone, to put the keyboard back where it was. */
  onClosed?: () => void
}

/** What's new in the portal, newest first. */
export function SoftwareUpdatesDialog({ open, onClose, onClosed }: SoftwareUpdatesDialogProps) {
  const titleId = useId()
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth="sm"
      disableRestoreFocus
      slotProps={{ transition: { onExited: onClosed } }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', pr: 2 }}>
        <DialogTitle id={titleId} sx={{ flex: 1 }}>
          Software Updates
        </DialogTitle>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <DialogContent>{open && <Updates />}</DialogContent>
    </Dialog>
  )
}

function Updates() {
  return (
    <QueryState query={useSoftwareUpdates()} label="software updates">
      {(updates) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {updates.map((update) => (
            <Box component="section" key={update.releasedOn}>
              <Typography variant="h3">Updated on {formatDate(update.releasedOn)}</Typography>
              {update.topics.map((topic) => (
                <Box key={topic.title} sx={{ mt: 1.5 }}>
                  <Typography variant="subtitle2" component="h4">
                    {topic.title}
                  </Typography>
                  <Box component="ul" sx={{ m: 0, pl: 2.5, typography: 'body2' }}>
                    {topic.changes.map((change) => (
                      <li key={change}>{change}</li>
                    ))}
                  </Box>
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      )}
    </QueryState>
  )
}
