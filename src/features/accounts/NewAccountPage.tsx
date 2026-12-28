import { useAccounts, useCreateCustomer } from '../../api/accounts'
import { findUtilities } from '../../api/sites'
import { useUsers } from '../../api/users'
import { QueryState } from '../../components/data'
import { useSignedInUser } from '../auth/signedInUser'
import { NewAccountView } from './NewAccountView'

/** /accounts/new: the Add Account page. */
export function NewAccountPage() {
  // Shown as the rep until another is picked. The fake API fills in the same person.
  const me = useSignedInUser().name ?? 'Me'
  const users = useUsers()
  const create = useCreateCustomer()
  return (
    <QueryState query={useAccounts()} label="accounts">
      {(accounts) => (
        <NewAccountView
          accounts={accounts}
          reps={users.data?.map((u) => u.name) ?? []}
          me={me}
          findUtilities={findUtilities}
          onCreate={create.mutateAsync}
          backTo="/accounts"
        />
      )}
    </QueryState>
  )
}
