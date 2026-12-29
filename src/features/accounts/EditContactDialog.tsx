import { useState } from 'react'
import type { AccountContact } from '../../api/accounts'
import type { Account } from '../../api/types'
import { FieldGrid, FormDialog, TextField, useFormSending } from '../../components/form'
import { formatPhone, isPhone } from '../../lib/phone'
import { emailProblem } from '../auth/authRules'
import { personLimits } from './person'

type Errors = Partial<Record<keyof AccountContact, string>>

export interface EditContactDialogProps {
  account: Account
  /** Saves the changes. The window stays open with an error if this fails. */
  onSubmit: (contact: AccountContact) => Promise<void>
  onClose: () => void
}

/** The edit button beside the account's name: its legal name, email and phone. */
export function EditContactDialog({ account, onSubmit, onClose }: EditContactDialogProps) {
  const [start] = useState<AccountContact>(() => ({
    name: account.name,
    email: account.email,
    phone: account.phone,
  }))
  const [values, setValues] = useState(start)
  const [errors, setErrors] = useState<Errors>({})
  const { state, send } = useFormSending()
  const dirty = JSON.stringify(values) !== JSON.stringify(start)
  const set = (field: keyof AccountContact, value: string) => {
    setValues((v) => ({ ...v, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  function submit() {
    const found: Errors = {
      name: values.name.trim() ? undefined : 'Enter their full legal name',
      email: values.email.trim() ? emailProblem(values.email.trim()) : 'Enter their email',
      phone: values.phone.trim() && !isPhone(values.phone) ? 'Enter a 10-digit phone number' : undefined,
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    void send(() =>
      onSubmit({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() ? formatPhone(values.phone) : '',
      }),
    )
  }

  return (
    <FormDialog
      title="Edit Contact Information"
      description={`Account ${account.accountNumber}`}
      submitLabel="Save Changes"
      onSubmit={submit}
      onClose={onClose}
      dirty={dirty}
      state={state}
      size="sm"
      failedMessage="Couldn't save the contact information. Check your connection and try again."
    >
      <FieldGrid columns={1}>
        <TextField
          label="Legal Name"
          required
          autoFocus
          value={values.name}
          onChange={(event) => set('name', event.target.value)}
          error={errors.name}
          slotProps={{ htmlInput: { maxLength: personLimits.name } }}
        />
        <TextField
          label="Email"
          required
          type="email"
          value={values.email}
          onChange={(event) => set('email', event.target.value)}
          error={errors.email}
          slotProps={{ htmlInput: { maxLength: personLimits.email } }}
        />
        <TextField
          label="Phone"
          type="tel"
          value={values.phone}
          onChange={(event) => set('phone', event.target.value)}
          error={errors.phone}
          slotProps={{ htmlInput: { inputMode: 'tel', maxLength: 20 } }}
        />
      </FieldGrid>
    </FormDialog>
  )
}
