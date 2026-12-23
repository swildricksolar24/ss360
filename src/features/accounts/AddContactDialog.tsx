import type { NewContact } from '../../api/types'
import {
  FieldGrid,
  FormDialog,
  FormSection,
  SelectField,
  TextField,
  useFormSending,
} from '../../components/form'
import { emptyPerson, personErrors, personFromForm, personLimits } from './person'
import { BusinessFields, PersonFields } from './PersonFields'
import { usePersonForm } from './usePersonForm'

const emptyContact = { ...emptyPerson, role: '' as NewContact['role'] | '', notes: '' }
/** Optional, so it can be cleared again. */
const roles = [
  { value: '', label: 'None' },
  { value: 'Agent', label: 'Agent' },
  { value: 'Homeowner', label: 'Homeowner' },
]

export interface AddContactDialogProps {
  customer: string
  /** Saves the contact. The window stays open with an error if this fails. */
  onSubmit: (contact: NewContact) => Promise<void>
  onClose: () => void
}

/** Someone else to reach about an account. Same questions as the live portal's Add Contact window. */
export function AddContactDialog({ customer, onSubmit, onClose }: AddContactDialogProps) {
  const { values, errors, setErrors, set, dirty } = usePersonForm(emptyContact)
  const { state, send } = useFormSending()

  function submit() {
    const found = personErrors(values)
    setErrors(found)
    if (Object.keys(found).length) return
    const { role, notes } = values
    void send(() => onSubmit({ ...personFromForm(values), role: role || null, notes: notes.trim() }))
  }

  return (
    <FormDialog
      title="Add Contact"
      description={customer}
      submitLabel="Add Contact"
      onSubmit={submit}
      onClose={onClose}
      dirty={dirty}
      state={state}
      failedMessage="Couldn't add the contact. Check your connection and try again."
    >
      <PersonFields title="Contact" values={values} errors={errors} onChange={set} />
      <FormSection title="Role and Notes" headingLevel={3}>
        <FieldGrid columns={2}>
          <SelectField
            label="Role"
            options={roles}
            value={values.role ?? ''}
            onChange={(role) => set({ role: role as typeof values.role })}
          />
          <TextField
            label="Contact Notes"
            span="full"
            multiline
            minRows={3}
            value={values.notes}
            onChange={(event) => set({ notes: event.target.value })}
            helperText={`${values.notes.length} of ${personLimits.notes} characters`}
            slotProps={{ htmlInput: { maxLength: personLimits.notes } }}
          />
        </FieldGrid>
        <BusinessFields values={values} onChange={set} />
      </FormSection>
    </FormDialog>
  )
}
