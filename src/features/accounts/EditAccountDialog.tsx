import { useState } from 'react'
import type { AccountEdit } from '../../api/accounts'
import type { Account } from '../../api/types'
import { FormDialog, useFormSending } from '../../components/form'
import { CustomerFields } from './CustomerFields'
import { accountErrors, accountFromForm, accountToForm } from './newAccount'
import { usePersonForm } from './usePersonForm'

export interface EditAccountDialogProps {
  account: Account
  /** For names to suggest under Referred By, and to spot a customer who already has an account. */
  accounts: readonly Account[]
  /** Who else can look after the account. */
  reps: readonly string[]
  /** The person signed in. */
  me: string
  /** Saves the changes. The window stays open with an error if this fails. */
  onSubmit: (edit: AccountEdit) => Promise<void>
  onClose: () => void
}

/**
 * The edit button beside the account's name: everything Add Account asked about the customer, as it
 * is now. The property is changed on the Details cards, and notes on Notes.
 */
export function EditAccountDialog({
  account,
  accounts,
  reps,
  me,
  onSubmit,
  onClose,
}: EditAccountDialogProps) {
  const [start] = useState(() => accountToForm(account))
  const { values, errors, setErrors, set, dirty } = usePersonForm(start)
  const { state, send } = useFormSending()

  function submit() {
    const found = accountErrors(values)
    setErrors(found)
    if (Object.keys(found).length) return
    // An empty rep is the person signed in, by name here, as the account already has one.
    void send(() => onSubmit({ ...accountFromForm(values), accountRep: values.accountRep || me }))
  }

  return (
    <FormDialog
      title="Edit Account"
      description={`Account ${account.accountNumber}`}
      submitLabel="Save Changes"
      onSubmit={submit}
      onClose={onClose}
      dirty={dirty}
      state={state}
      failedMessage="Couldn't save the account. Check your connection and try again."
    >
      <CustomerFields
        values={values}
        errors={errors}
        set={set}
        accounts={accounts}
        reps={reps}
        me={me}
        accountNumber={account.accountNumber}
      />
    </FormDialog>
  )
}
