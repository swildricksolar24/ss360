import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { useState } from 'react'
import type { NewNote, NotifyPerson } from '../../api/types'
import {
  CheckboxGroup,
  FieldGrid,
  FormDialog,
  FormSection,
  TextField,
  useFormSending,
} from '../../components/form'
import { useRole } from '../auth/signedInUser'

/** The live portal's limit. */
const maxNote = 2400
/** Who can be notified. On live a DRM isn't offered themself. */
const everyone: readonly NotifyPerson[] = ['Account Rep', 'DRM', 'Order Processor']

export interface AddNoteDialogProps {
  customer: string
  /** Saves the note. The window stays open with an error if this fails. */
  onSubmit: (note: NewNote) => Promise<void>
  onClose: () => void
}

/** A note on an account. Same questions as the live portal's Add Note window, on the form standard. */
export function AddNoteDialog({ customer, onSubmit, onClose }: AddNoteDialogProps) {
  const [note, setNote] = useState('')
  const [pinned, setPinned] = useState(false)
  const [notify, setNotify] = useState<string[]>([])
  const [error, setError] = useState<string>()
  const { state, send } = useFormSending()
  const role = useRole()
  const peopleOptions = everyone
    .filter((person) => person !== role)
    .map((person) => ({ value: person, label: person }))

  function submit() {
    const text = note.trim()
    setError(text ? undefined : 'Write a note')
    if (text) void send(() => onSubmit({ note: text, pinned, notify: notify as NotifyPerson[] }))
  }

  return (
    <FormDialog
      title="Add Note"
      description={customer}
      size="sm"
      submitLabel="Add Note"
      onSubmit={submit}
      onClose={onClose}
      dirty={note.trim() !== '' || pinned || notify.length > 0}
      state={state}
      failedMessage="Couldn't add the note. Check your connection and try again."
    >
      <FormSection title="Note and Notifications" headingLevel={3}>
        <FieldGrid columns={1}>
          <TextField
            label="Note"
            required
            multiline
            minRows={4}
            maxRows={12}
            value={note}
            onChange={(event) => {
              setNote(event.target.value)
              setError(undefined)
            }}
            error={error}
            helperText={`${note.length.toLocaleString('en-US')} of ${maxNote.toLocaleString('en-US')} characters`}
            slotProps={{ htmlInput: { maxLength: maxNote } }}
          />
          <FormControlLabel
            label="Pin Note"
            control={<Checkbox checked={pinned} onChange={(event) => setPinned(event.target.checked)} />}
            sx={{ justifySelf: 'start' }}
          />
          <CheckboxGroup label="Notify to" options={peopleOptions} value={notify} onChange={setNotify} />
        </FieldGrid>
      </FormSection>
    </FormDialog>
  )
}
