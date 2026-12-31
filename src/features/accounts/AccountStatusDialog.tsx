import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import type { Account, AccountStatus } from '../../api/types'
import { TextField } from '../../components/form/TextField'
import { AccountNames } from './AccountNames'
import { countAccounts } from './countAccounts'

/** Same limit as the live portal. */
const maxNotes = 250

export interface AccountStatusDialogProps {
  /** The checked accounts, including any that already have the new status. */
  accounts: Account[]
  /** The status to change them to. */
  status: AccountStatus
  /** Saves the change. The window stays open with an error if this fails. */
  onConfirm: (accounts: Account[], status: AccountStatus, notes: string) => Promise<void>
  onClose: () => void
}

/** Asks before activating or deactivating accounts, and names every account that will change. */
export function AccountStatusDialog({ accounts, status, onConfirm, onClose }: AccountStatusDialogProps) {
  const [notes, setNotes] = useState('')
  const [state, setState] = useState<'ready' | 'saving' | 'failed'>('ready')
  const titleId = useId()
  const changing = accounts.filter((a) => a.status !== status)
  const unchanged = accounts.length - changing.length
  const verb = status === 'Active' ? 'Activate' : 'Deactivate'
  const saving = state === 'saving'

  async function confirm() {
    setState('saving')
    try {
      await onConfirm(changing, status, notes.trim())
    } catch {
      setState('failed')
    }
  }

  return (
    <Dialog open onClose={() => !saving && onClose()} aria-labelledby={titleId} fullWidth maxWidth="xs">
      <DialogTitle id={titleId}>
        {verb} {countAccounts(changing.length)}?
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <AccountNames accounts={changing} />
        {unchanged > 0 && (
          <Typography variant="body2" color="textSecondary">
            {countAccounts(unchanged)} you checked {unchanged === 1 ? 'is' : 'are'} already{' '}
            {status.toLowerCase()} and won't change.
          </Typography>
        )}
        {status === 'Inactive' && (
          <Box>
            <TextField
              label="Notes"
              multiline
              minRows={3}
              value={notes}
              disabled={saving}
              onChange={(e) => setNotes(e.target.value)}
              helperText={`${notes.length} of ${maxNotes} characters`}
              slotProps={{ htmlInput: { maxLength: maxNotes } }}
            />
          </Box>
        )}
        {state === 'failed' && (
          <Alert severity="error">
            Couldn't {verb.toLowerCase()} the accounts. Check your connection and try again.
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={() => void confirm()} loading={saving}>
          {state === 'failed' ? 'Try Again' : verb}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
