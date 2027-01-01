import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import { useRef } from 'react'
import type { OrderNote } from '../../api/types'
import { ListRow, RowList } from '../../components/data'
import { useFormSending, useUnsavedChanges } from '../../components/form'
import { formatDateTime } from '../../lib/format'

export const maxNoteLength = 1000

export interface OrderNotesProps {
  notes: readonly OrderNote[]
  /** What is typed but not added yet. The page keeps it, so submitting the order can add it too. */
  draft: string
  onDraft: (draft: string) => void
  /** Left out where notes can only be read. */
  onAdd?: (note: string) => Promise<unknown>
}

/** Notes between the dealer and the order processing team, newest first. Both sides see all of them. */
export function OrderNotes({ notes, draft, onDraft, onAdd }: OrderNotesProps) {
  const { state, send, reset } = useFormSending()
  const root = useRef<HTMLFormElement>(null)
  const note = draft.trim()
  const add = async () => {
    const done = await send(async () => {
      await onAdd?.(note)
    })
    if (done) {
      onDraft('')
      reset()
    }
    return done
  }
  const unsaved = useUnsavedChanges({
    dirty: Boolean(onAdd && note),
    saving: state === 'sending',
    save: add,
    form: root,
  })
  return (
    <>
      {onAdd && (
        <Box
          component="form"
          ref={root}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (note) void add()
          }}
          sx={{ display: 'grid', gap: 1, justifyItems: 'start' }}
        >
          <TextField
            // The heading over it is its label.
            placeholder="Write a note"
            fullWidth
            multiline
            minRows={2}
            value={draft}
            onChange={(event) => onDraft(event.target.value)}
            slotProps={{ htmlInput: { maxLength: maxNoteLength, 'aria-label': 'Order Note' } }}
          />
          {state === 'failed' && (
            <Alert severity="error">Couldn't add the note. Check your connection and try again.</Alert>
          )}
          <Button
            type="submit"
            size="small"
            variant="outlined"
            disabled={!note}
            loading={state === 'sending'}
          >
            Add Order Note
          </Button>
        </Box>
      )}
      {notes.length > 0 && (
        <RowList label="Order Notes">
          {notes.toReversed().map(({ id, note: text, by, on }) => (
            <ListRow
              key={id}
              detail={
                <>
                  <Box component="span" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                    {text}
                  </Box>
                  <Box
                    component="span"
                    sx={{ display: 'block', typography: 'body2', color: 'text.secondary' }}
                  >
                    {by}, {formatDateTime(on)}
                  </Box>
                </>
              }
            />
          ))}
        </RowList>
      )}
      {!notes.length && !onAdd && <Box sx={{ color: 'text.secondary' }}>No notes yet.</Box>}
      {unsaved.dialog}
    </>
  )
}
