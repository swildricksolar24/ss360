import { useState } from 'react'
import { FormDialog, TextField } from '../../components/form'
import { proposalLimits } from './newProposal'

export interface ProposalNameDialogProps {
  name: string
  /** Keeps the name on the form. It's saved with the rest of the proposal. */
  onSave: (name: string) => void
  onClose: () => void
}

/** Names a proposal that is still on its form. */
export function ProposalNameDialog({ name, onSave, onClose }: ProposalNameDialogProps) {
  const [value, setValue] = useState(name)
  return (
    <FormDialog
      title="Proposal Name"
      submitLabel="Save"
      onSubmit={() => onSave(value.trim())}
      onClose={onClose}
      dirty={value !== name}
    >
      <TextField
        label="Proposal Name"
        required={false}
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        helperText="Without one, it goes by its proposal number."
        slotProps={{ htmlInput: { maxLength: proposalLimits.proposalName } }}
      />
    </FormDialog>
  )
}
