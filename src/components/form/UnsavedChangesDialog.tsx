import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { useId } from 'react'

export interface UnsavedChangesDialogProps {
  open: boolean
  /** Saving is under way, so the buttons wait. */
  saving?: boolean
  onKeepEditing: () => void
  onDiscard: () => void
  onSave: () => void
}

/** Asks what to do with edits before leaving a form page. The live portal calls it "Confirm Changes". */
export function UnsavedChangesDialog({
  open,
  saving = false,
  onKeepEditing,
  onDiscard,
  onSave,
}: UnsavedChangesDialogProps) {
  const titleId = useId()
  return (
    <Dialog open={open} onClose={() => !saving && onKeepEditing()} aria-labelledby={titleId}>
      <DialogTitle id={titleId}>Save your changes?</DialogTitle>
      <DialogContent>
        <Typography>You have unsaved changes on this page.</Typography>
      </DialogContent>
      <DialogActions>
        <Button variant="text" color="inherit" disabled={saving} onClick={onKeepEditing} sx={{ mr: 'auto' }}>
          Keep editing
        </Button>
        <Button variant="outlined" disabled={saving} onClick={onDiscard}>
          Discard
        </Button>
        <Button variant="contained" loading={saving} onClick={onSave}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  )
}
