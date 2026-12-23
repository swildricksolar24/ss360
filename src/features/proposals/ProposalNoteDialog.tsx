import { useState } from 'react'
import { FormDialog, FormSection, TextField, useFormSending } from '../../components/form'
import { proposalLimits } from './newProposal'

export interface ProposalNoteDialogProps {
  proposalNumber: string
  /** Saves the note. The window stays open with an error if this fails. */
  onSave: (note: string) => Promise<unknown>
  onClose: () => void
}

/** Adds an internal note to a proposal. It shows in the account's notes too. */
export function ProposalNoteDialog({ proposalNumber, onSave, onClose }: ProposalNoteDialogProps) {
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()
  const text = note.trim()
  return (
    <FormDialog
      title="Add Notes"
      description={`Proposal ${proposalNumber}. The customer doesn't see this.`}
      size="sm"
      submitLabel="Add Notes"
      dirty={text !== ''}
      state={state}
      failedMessage="Couldn't add the note. Check your connection and try again."
      onClose={onClose}
      onSubmit={() => {
        setTried(true)
        if (text)
          void send(async () => {
            await onSave(text)
          })
      }}
    >
      <FormSection title="Internal Note" headingLevel={3}>
        <TextField
          label="Note"
          required
          multiline
          minRows={4}
          maxRows={12}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          error={tried && !text ? 'Write a note' : undefined}
          slotProps={{ htmlInput: { maxLength: proposalLimits.note } }}
        />
      </FormSection>
    </FormDialog>
  )
}
