import Button from '@mui/material/Button'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useAccounts, useCreateCustomer } from '../../api/accounts'
import { findUtilities } from '../../api/sites'
import { useUsers } from '../../api/users'
import { accountPath } from '../../lib/paths'
import { useSignedInUser } from '../auth/signedInUser'
import { AddAccountDialog } from './AddAccountDialog'

/**
 * The Add Account button, on the dashboard and Accounts, and its window. Once saved, the new account
 * opens on its site.
 */
export function AddAccountButton({ startIcon, disabled }: { startIcon?: ReactNode; disabled?: boolean }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const accounts = useAccounts()
  const users = useUsers()
  const create = useCreateCustomer()
  // The fake API fills in the same person when no other rep is picked.
  const me = useSignedInUser().name ?? 'Me'
  return (
    <>
      <Button variant="contained" startIcon={startIcon} disabled={disabled} onClick={() => setOpen(true)}>
        Add Account
      </Button>
      {open && (
        <AddAccountDialog
          accounts={accounts.data ?? []}
          reps={users.data?.map((u) => u.name) ?? []}
          me={me}
          findUtilities={findUtilities}
          onCreate={async (customer) => {
            const { account, site } = await create.mutateAsync(customer)
            setOpen(false)
            void navigate(accountPath(account.accountNumber, 'details', site?.siteNumber), {
              state: { notice: `${account.name} was added.` },
            })
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
