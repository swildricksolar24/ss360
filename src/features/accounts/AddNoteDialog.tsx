import CheckIcon from '@mui/icons-material/Check'
import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import FormControlLabel from '@mui/material/FormControlLabel'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import type { NewNote, NotifyPerson } from '../../api/types'
import { FieldGrid, FormDialog, TextField, useFormSending } from '../../components/form'
import { useRole } from '../auth/signedInUser'
import { maxNote } from './notes'

/** Who can be told about a note. Nobody is offered themself. */
const everyone: readonly NotifyPerson[] = ['Installer', 'Dealer', 'Energy Consultant', 'DRM']

export interface AddNoteDialogProps {
  /** Saves the note. The window stays open with an error if this fails. */
  onSubmit: (note: NewNote) => Promise<void>
  onClose: () => void
}

/** A note on an account: the note, whether it's pinned or pops up, and who to tell about it. */
export function AddNoteDialog({ onSubmit, onClose }: AddNoteDialogProps) {
  const [note, setNote] = useState('')
  const [pinned, setPinned] = useState(false)
  const [popup, setPopup] = useState(false)
  const [notify, setNotify] = useState<NotifyPerson[]>([])
  const [error, setError] = useState<string>()
  const { state, send } = useFormSending()
  const role = useRole()
  const notifyId = useId()
  const people = everyone.filter((person) => person !== role)

  function submit() {
    const text = note.trim()
    setError(text ? undefined : 'Write the note first.')
    if (text) void send(() => onSubmit({ note: text, pinned, popup, notify }))
  }

  return (
    <FormDialog
      title="Add Note"
      size="md"
      submitLabel="Add Note"
      onSubmit={submit}
      onClose={onClose}
      dirty={note.trim() !== '' || pinned || popup || notify.length > 0}
      state={state}
      failedMessage="Couldn't add the note. Check your connection and try again."
    >
      <FieldGrid columns={1}>
        <TextField
          label="Note"
          required
          multiline
          minRows={6}
          maxRows={14}
          placeholder="Gate code is 4412. The dog is friendly."
          value={note}
          onChange={(event) => {
            setNote(event.target.value)
            setError(undefined)
          }}
          error={error}
          slotProps={{ htmlInput: { maxLength: maxNote } }}
        />
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
          <FormControlLabel
            label="Pin it to the top of the notes"
            control={<Checkbox checked={pinned} onChange={(event) => setPinned(event.target.checked)} />}
            sx={{ alignSelf: 'flex-start' }}
          />
          <FormControlLabel
            label="Pop-up: show it each time I open this account"
            control={<Checkbox checked={popup} onChange={(event) => setPopup(event.target.checked)} />}
            sx={{ alignSelf: 'flex-start' }}
          />
        </Box>
        <Box
          role="group"
          aria-labelledby={notifyId}
          sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}
        >
          <Typography id={notifyId} variant="subtitle2" component="span">
            Notify
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {people.map((person) => {
              const on = notify.includes(person)
              return (
                <Chip
                  key={person}
                  label={person}
                  icon={on ? <CheckIcon /> : undefined}
                  color={on ? 'primary' : 'default'}
                  variant={on ? 'filled' : 'outlined'}
                  aria-pressed={on}
                  onClick={() => setNotify(on ? notify.filter((p) => p !== person) : [...notify, person])}
                />
              )
            })}
          </Box>
        </Box>
      </FieldGrid>
    </FormDialog>
  )
}
