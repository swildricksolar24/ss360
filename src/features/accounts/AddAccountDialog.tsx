import type { AccountSource, NewAccount } from '../../api/types'
import {
  ConditionalField,
  FieldGrid,
  FormDialog,
  FormSection,
  RadioCards,
  SearchSelectField,
  SelectField,
  useFormSending,
} from '../../components/form'
import { accountErrors, accountFromForm, emptyAccount, maxReferredBy, sources } from './newAccount'
import { BusinessFields, PersonFields } from './PersonFields'
import { usePersonForm } from './usePersonForm'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const sourceOptions = toOptions(sources)
const roles = toOptions(['Homeowner', 'Agent'])

export interface AddAccountDialogProps {
  /** Names to suggest for who referred the customer. */
  knownNames: readonly string[]
  /** Saves the account. `addSite` is false for "Add Site Later". The window stays open if this fails. */
  onSubmit: (account: NewAccount, addSite: boolean) => Promise<void>
  onClose: () => void
}

/** Adds a customer. Same questions as the live portal's Add New Account window, on the form standard. */
export function AddAccountDialog({ knownNames, onSubmit, onClose }: AddAccountDialogProps) {
  const { values, errors, setErrors, set, dirty } = usePersonForm(emptyAccount)
  const { state, send } = useFormSending()

  function submit(addSite: boolean) {
    const found = accountErrors(values)
    setErrors(found)
    if (Object.keys(found).length) return
    void send(() => onSubmit(accountFromForm(values), addSite))
  }

  return (
    <FormDialog
      title="Add New Account"
      submitLabel="Add Site"
      onSubmit={() => submit(true)}
      secondary={{ label: 'Add Site Later', onSubmit: () => submit(false) }}
      onClose={onClose}
      dirty={dirty}
      state={state}
      failedMessage="Couldn't add the account. Check your connection and try again."
    >
      <PersonFields title="Customer" values={values} errors={errors} onChange={set} />
      <FormSection title="About the Account" headingLevel={3}>
        <FieldGrid columns={2}>
          <SelectField
            label="Source"
            required
            options={sourceOptions}
            value={values.source}
            onChange={(source) => set({ source: source as AccountSource })}
          />
          <ConditionalField value={values.source} showWhen="Referral">
            <SearchSelectField
              label="Referred By"
              options={knownNames}
              value={values.referredBy}
              onChange={(referredBy) => set({ referredBy })}
              allowNew
              maxLength={maxReferredBy}
              helperText="Pick someone you know, or type a new name."
            />
          </ConditionalField>
          <RadioCards
            label="Role"
            name="role"
            required
            options={roles}
            value={values.role}
            onChange={(role) => set({ role: role as NewAccount['role'] })}
          />
        </FieldGrid>
        <BusinessFields values={values} onChange={set} />
      </FormSection>
    </FormDialog>
  )
}
