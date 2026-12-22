import { useAccounts, useSetAccountStatus, useTransferAccounts } from '../../api/accounts'
import { useUsers } from '../../api/users'
import { QueryState } from '../../components/data'
import { AddAccountButton } from './AddAccountButton'
import { AccountsView } from './AccountsView'

export function AccountsPage() {
  const users = useUsers()
  const setStatus = useSetAccountStatus()
  const transfer = useTransferAccounts()
  return (
    <QueryState query={useAccounts()} label="accounts">
      {(accounts) => (
        <AccountsView
          accounts={accounts}
          users={users}
          actions={<AddAccountButton />}
          onSetStatus={setStatus.mutateAsync}
          onTransfer={transfer.mutateAsync}
        />
      )}
    </QueryState>
  )
}
