import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { useEffect, useId, useState } from 'react'
import type { AccountNote } from '../../api/types'
import { formatDate } from '../../lib/format'

/** The account opened last, so moving around inside it doesn't show the notes again. */
let openAccount: string | null = null
let leaving: ReturnType<typeof setTimeout> | undefined

/**
 * Notes marked Pop-up, shown once each time the account is opened. Going between its own pages
 * (a proposal, an order, the Activity Log) doesn't count as opening it again; leaving it does.
 */
export function NotePopups({
  accountNumber,
  notes,
}: {
  accountNumber: string
  notes: readonly AccountNote[]
}) {
  const [opened] = useState(() => {
    clearTimeout(leaving)
    const fresh = openAccount !== accountNumber
    openAccount = accountNumber
    return fresh
  })
  // The page changing inside the account remounts this at once; only a real exit clears it.
  useEffect(
    () => () => {
      leaving = setTimeout(() => {
        openAccount = null
      })
    },
    [],
  )
  const [shown] = useState(() => (opened ? notes.filter((n) => n.popup) : []))
  const [open, setOpen] = useState(shown.length > 0)
  const titleId = useId()
  if (!shown.length) return null
  return (
    <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby={titleId} fullWidth maxWidth="xs">
      <DialogTitle id={titleId}>{shown.length > 1 ? 'Notes to Remember' : 'Note to Remember'}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {shown.map((note) => (
          <Box key={note.id}>
            <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{note.note}</Typography>
            <Typography variant="body2" color="textSecondary">
              {note.createdBy} · {formatDate(note.modifiedOn)}
            </Typography>
          </Box>
        ))}
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={() => setOpen(false)}>
          Got It
        </Button>
      </DialogActions>
    </Dialog>
  )
}
