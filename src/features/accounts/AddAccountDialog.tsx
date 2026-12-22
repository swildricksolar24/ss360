import Add from '@mui/icons-material/Add'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { useState } from 'react'
import type { AccountSource, NewAccount } from '../../api/types'
import {
  ConditionalField,
  FieldGrid,
  FormDialog,
  FormSection,
  RadioCards,
  SearchSelectField,
  SelectField,
  TextField,
  useFormSending,
} from '../../components/form'
import {
  accountErrors,
  accountFromForm,
  accountLimits,
  emptyAccount,
  sources,
  type AccountErrors,
  type AccountForm,
} from './newAccount'
import { PhoneFields } from './PhoneFields'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const sourceOptions = toOptions(sources)
const roles = toOptions(['Homeowner', 'Agent'])
const titles = toOptions(['Co-Owner', 'Manager', 'Owner'])

export interface AddAccountDialogProps {
  /** Names to suggest for who referred the customer. */
  knownNames: readonly string[]
  /** Saves the account. `addSite` is false for "Add Site Later". The window stays open if this fails. */
  onSubmit: (account: NewAccount, addSite: boolean) => Promise<void>
  onClose: () => void
}

/** Adds a customer. Same questions as the live portal's Add New Account window, on the form standard. */
export function AddAccountDialog({ knownNames, onSubmit, onClose }: AddAccountDialogProps) {
  const [values, setValues] = useState(emptyAccount)
  const [errors, setErrors] = useState<AccountErrors>({})
  const [moreEmails, setMoreEmails] = useState(false)
  const { state, send } = useFormSending()

  const set = (change: Partial<AccountForm>) => {
    setValues((v) => ({ ...v, ...change }))
    setErrors((e) => ({
      ...e,
      ...Object.fromEntries(Object.keys(change).map((field) => [field, undefined])),
    }))
  }
  const text = (field: 'name' | 'email' | 'cc' | 'bcc' | 'company') => ({
    value: values[field],
    onChange: (event: { target: { value: string } }) => set({ [field]: event.target.value }),
    error: field === 'company' ? undefined : errors[field],
    // Autofill would offer the dealer's own details, not the customer's.
    autoComplete: 'off',
    slotProps: { htmlInput: { maxLength: accountLimits[field] } },
  })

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
      dirty={values !== emptyAccount}
      state={state}
      failedMessage="Couldn't add the account. Check your connection and try again."
    >
      <FormSection title="Customer" headingLevel={3}>
        <FieldGrid columns={2}>
          <TextField {...text('name')} label="Legal Name" required />
          <TextField {...text('email')} label="Email" type="email" required />
          {moreEmails && (
            <>
              <TextField {...text('cc')} label="CC" autoFocus helperText="Put a comma between emails." />
              <TextField {...text('bcc')} label="BCC" helperText="Put a comma between emails." />
            </>
          )}
        </FieldGrid>
        {!moreEmails && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<Add />}
            onClick={() => setMoreEmails(true)}
            sx={{ alignSelf: 'flex-start' }}
          >
            Add CC or BCC
          </Button>
        )}
      </FormSection>

      <FormSection title="Phone" headingLevel={3}>
        <PhoneFields
          phones={values.phones}
          primary={values.primaryPhone}
          onChange={(phones, primaryPhone) => set({ phones, primaryPhone })}
          errors={errors.phones}
        />
      </FormSection>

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
              maxLength={accountLimits.referredBy}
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
        <FormControlLabel
          label="This is a business account"
          control={
            <Checkbox
              checked={values.isBusiness}
              onChange={(event) => set({ isBusiness: event.target.checked })}
            />
          }
          sx={{ alignSelf: 'flex-start' }}
        />
        <ConditionalField value={values.isBusiness} showWhen={true}>
          <FieldGrid columns={2}>
            <TextField {...text('company')} label="Company" />
            <SelectField
              label="Title"
              options={titles}
              value={values.title}
              onChange={(title) => set({ title })}
            />
          </FieldGrid>
        </ConditionalField>
      </FormSection>
    </FormDialog>
  )
}
