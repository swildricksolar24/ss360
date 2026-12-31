import ChevronLeft from '@mui/icons-material/ChevronLeft'
import ChevronRight from '@mui/icons-material/ChevronRight'
import CloseIcon from '@mui/icons-material/Close'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Dialog from '@mui/material/Dialog'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useEffect, useId, useState, type ReactNode } from 'react'
import type { AccountNote } from '../../api/types'
import { ConfirmDialog, StatusChip, TableLink } from '../../components/data'
import { TextField, useFormSending } from '../../components/form'
import { formatDateTime } from '../../lib/format'
import { proposalPath } from '../../lib/paths'
import { shadow } from '../../theme'
import { useSignedInUser } from '../auth/signedInUser'
import type { RecordActions } from './AccountRecordPanel'
import { maxNote, wroteIt } from './notes'

export interface NoteViewerProps {
  /** The notes, in the order the arrows step through them. */
  notes: readonly AccountNote[]
  /** The note showing, or null when the window is closed. */
  openId: string | null
  onOpen: (id: string | null) => void
  accountNumber: string
  /** Changes and deletes notes. Left out, the window only shows them. Either way, only your own. */
  actions?: RecordActions
}

/**
 * One of an account's notes, in a window, with arrows to the ones before and after it. A note you
 * wrote opens ready to change: its text, pin and pop-up, then Save, or Delete. Anyone else's is read only.
 */
export function NoteViewer({ notes, openId, onOpen, accountNumber, actions }: NoteViewerProps) {
  const index = notes.findIndex((n) => n.id === openId)
  const note = notes[index] as AccountNote | undefined
  const titleId = useId()
  if (!note) return null
  return (
    <Dialog
      open
      onClose={() => onOpen(null)}
      aria-labelledby={titleId}
      fullWidth
      maxWidth="md"
      slotProps={{ paper: { sx: { overflow: 'visible' } } }}
    >
      <NoteWindow
        // A fresh draft for each note.
        key={note.id}
        note={note}
        titleId={titleId}
        place={{ index, total: notes.length }}
        step={(by) => {
          const next = notes[index + by]
          if (next) onOpen(next.id)
        }}
        hasStep={(by) => Boolean(notes[index + by])}
        close={() => onOpen(null)}
        accountNumber={accountNumber}
        actions={actions}
      />
    </Dialog>
  )
}

interface NoteWindowProps {
  note: AccountNote
  titleId: string
  place: { index: number; total: number }
  step: (by: number) => void
  hasStep: (by: number) => boolean
  close: () => void
  accountNumber: string
  actions?: RecordActions
}

function NoteWindow({ note, titleId, place, step, hasStep, close, accountNumber, actions }: NoteWindowProps) {
  const user = useSignedInUser()
  const mine = Boolean(actions) && wroteIt(note, user)
  const [text, setText] = useState(note.note)
  const [pinned, setPinned] = useState(note.pinned === true)
  const [popup, setPopup] = useState(note.popup === true)
  const [error, setError] = useState<string>()
  const [deleting, setDeleting] = useState(false)
  const { state, send, reset } = useFormSending()
  const dirty =
    mine && (text !== note.note || pinned !== (note.pinned === true) || popup !== (note.popup === true))

  // The arrow keys step through the notes too, unless a box is in use or there are changes to save.
  useEffect(() => {
    if (dirty || deleting) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest('input, textarea')) return
      if (event.key === 'ArrowLeft') step(-1)
      if (event.key === 'ArrowRight') step(1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  async function save() {
    if (!text.trim()) return setError('Write the note first.')
    // It stays open, now with nothing to save.
    if (await send(() => actions!.change('notes', note.id, { note: text.trim(), pinned, popup }))) reset()
  }

  const arrow = (side: 'left' | 'right', label: string, by: number, icon: ReactNode) => (
    <Tooltip title={dirty ? 'Save or undo your changes first' : ''}>
      <Box
        component="span"
        sx={{ position: 'absolute', top: '50%', [side]: { xs: -12, sm: -20 }, transform: 'translateY(-50%)' }}
      >
        <IconButton
          aria-label={label}
          disabled={dirty || !hasStep(by)}
          onClick={() => step(by)}
          sx={{
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'divider',
            boxShadow: shadow.panel,
            '&:hover': { bgcolor: 'background.paper' },
            '&.Mui-disabled': { bgcolor: 'background.paper', opacity: 0.5 },
          }}
        >
          {icon}
        </IconButton>
      </Box>
    </Tooltip>
  )

  return (
    <>
      <Box
        component="form"
        noValidate
        aria-labelledby={titleId}
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (dirty) void save()
          else close()
        }}
      >
        {arrow('left', 'Previous note', -1, <ChevronLeft />)}
        {arrow('right', 'Next note', 1, <ChevronRight />)}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', px: 2.5, pt: 2, pb: 1 }}>
          <Typography id={titleId} variant="h2">
            {note.type} Note
          </Typography>
          {!mine && note.pinned && <StatusChip label="Pinned" />}
          {!mine && note.popup && <StatusChip label="Pop-up" />}
          <IconButton aria-label="Close" onClick={close} sx={{ ml: 'auto' }}>
            <CloseIcon />
          </IconButton>
        </Box>
        <Box sx={{ px: 2.5, py: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {mine ? (
            <>
              <TextField
                label="Note"
                required
                multiline
                minRows={6}
                maxRows={14}
                value={text}
                onChange={(event) => {
                  setText(event.target.value)
                  setError(undefined)
                  reset()
                }}
                error={error}
                slotProps={{ htmlInput: { maxLength: maxNote } }}
              />
              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                <FormControlLabel
                  label="Pin it to the top of the notes"
                  control={
                    <Checkbox checked={pinned} onChange={(event) => setPinned(event.target.checked)} />
                  }
                  sx={{ alignSelf: 'flex-start' }}
                />
                <FormControlLabel
                  label="Pop-up: show it each time I open this account"
                  control={<Checkbox checked={popup} onChange={(event) => setPopup(event.target.checked)} />}
                  sx={{ alignSelf: 'flex-start' }}
                />
              </Box>
              {state === 'failed' && (
                <Alert severity="error">Couldn't save the note. Check your connection and try again.</Alert>
              )}
            </>
          ) : (
            <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere', minHeight: 120 }}>
              {note.note}
            </Typography>
          )}
          <Typography variant="body2" color="textSecondary">
            {note.createdBy} · {formatDateTime(note.modifiedOn)}
            {note.proposalNumber && (
              <>
                {' · Proposal '}
                <TableLink to={proposalPath({ accountNumber, proposalNumber: note.proposalNumber })}>
                  {note.proposalNumber}
                </TableLink>
              </>
            )}
            {!mine && actions && ' · Only the writer can change it.'}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2.5, pt: 1.5, pb: 2 }}>
          {mine && (
            <Button variant="contained" color="error" onClick={() => setDeleting(true)}>
              Delete
            </Button>
          )}
          <Typography variant="body2" color="textSecondary" sx={{ mx: 'auto', px: 1 }}>
            {place.index + 1} of {place.total}
          </Typography>
          {dirty && (
            <Button
              variant="outlined"
              onClick={() => {
                setText(note.note)
                setPinned(note.pinned === true)
                setPopup(note.popup === true)
                setError(undefined)
                reset()
              }}
            >
              Undo Changes
            </Button>
          )}
          <Button type="submit" variant="contained" loading={state === 'sending'}>
            {dirty ? 'Save' : 'Done'}
          </Button>
        </Box>
      </Box>
      {deleting && actions && (
        <ConfirmDialog
          title="Delete this note?"
          confirmLabel="Delete Note"
          failedMessage="Couldn't delete the note. Check your connection and try again."
          onConfirm={async () => {
            await actions.remove('notes', note.id)
            setDeleting(false)
            close()
          }}
          onClose={() => setDeleting(false)}
        >
          It comes off the account for everyone. This can't be undone.
        </ConfirmDialog>
      )}
    </>
  )
}
