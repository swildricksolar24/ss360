import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { useId, useState, type ReactNode } from 'react'

export interface ConfirmDialogProps {
  /** A question, e.g. "Cancel this proposal?" */
  title: string
  /** What will happen. */
  children: ReactNode
  /** What the main button does, e.g. "Cancel proposal". */
  confirmLabel: string
  /** The way out. Default "Cancel"; use other words when that is also what's being confirmed. */
  closeLabel?: string
  /** Shown if `onConfirm` fails. */
  failedMessage: string
  /** "sm" when there's more to read. */
  maxWidth?: 'xs' | 'sm'
  onConfirm: () => Promise<unknown>
  /** Also called once `onConfirm` is done. */
  onClose: () => void
}

/** Asks before doing something that matters. Stays open with an error if it fails. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  closeLabel = 'Cancel',
  failedMessage,
  maxWidth = 'xs',
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready')
  const titleId = useId()
  const busy = state === 'busy'

  async function confirm() {
    setState('busy')
    try {
      await onConfirm()
      onClose()
    } catch {
      setState('failed')
    }
  }

  return (
    <Dialog open onClose={() => !busy && onClose()} aria-labelledby={titleId} fullWidth maxWidth={maxWidth}>
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {children}
        {state === 'failed' && <Alert severity="error">{failedMessage}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose} disabled={busy}>
          {closeLabel}
        </Button>
        <Button variant="contained" onClick={() => void confirm()} loading={busy}>
          {state === 'failed' ? 'Try Again' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
