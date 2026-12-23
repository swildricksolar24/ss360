import type { NewReferral } from '../../api/types'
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

const emptyReferral = { ...emptyPerson, relation: '' as NewReferral['relation'] | '', notes: '' }
/** Optional, so it can be cleared again. */
const relations = [
  { value: '', label: 'None' },
  ...['Brother', 'Father', 'Friend', 'Mother'].map((name) => ({ value: name, label: name })),
]

export interface AddReferralDialogProps {
  customer: string
  /** Emails that already belong to a customer or referral. A referral needs its own. */
  takenEmails: readonly string[]
  /** Saves the referral. The window stays open with an error if this fails. */
  onSubmit: (referral: NewReferral) => Promise<void>
  onClose: () => void
}

/** Someone the customer sent our way. Same questions as the live portal's Add Referral window. */
export function AddReferralDialog({ customer, takenEmails, onSubmit, onClose }: AddReferralDialogProps) {
  const { values, errors, setErrors, set, dirty } = usePersonForm(emptyReferral)
  const { state, send } = useFormSending()

  function submit() {
    const found = personErrors(values)
    const email = values.email.trim().toLowerCase()
    if (!found.email && takenEmails.some((taken) => taken.toLowerCase() === email))
      found.email = 'This email is already in use. Enter another one.'
    setErrors(found)
    if (Object.keys(found).length) return
    const { relation, notes } = values
    void send(() => onSubmit({ ...personFromForm(values), relation: relation || null, notes: notes.trim() }))
  }

  return (
    <FormDialog
      title="Add Referral"
      description={`Referred by ${customer}`}
      submitLabel="Add Referral"
      onSubmit={submit}
      onClose={onClose}
      dirty={dirty}
      state={state}
      failedMessage="Couldn't add the referral. Check your connection and try again."
    >
      <PersonFields title="Referral" values={values} errors={errors} onChange={set} />
      <FormSection title="Relation and Note" headingLevel={3}>
        <FieldGrid columns={2}>
          <SelectField
            label="Relation"
            options={relations}
            value={values.relation ?? ''}
            onChange={(relation) => set({ relation: relation as typeof values.relation })}
            helperText="How the customer knows them."
          />
          <TextField
            label="Note"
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
