import { useAccounts, useSetAccountStatus, useTransferAccounts } from '../../api/accounts'
import { useUsers } from '../../api/users'
import { QueryState } from '../../components/data'
import { useRole } from '../auth/signedInUser'
import { AddAccountButton } from './AddAccountButton'
import { AccountsView } from './AccountsView'

export function AccountsPage() {
  const users = useUsers()
  const role = useRole()
  // On live the DRM sees these actions, but switched off.
  const drm = role === 'DRM'
  const setStatus = useSetAccountStatus()
  const transfer = useTransferAccounts()
  return (
    <QueryState query={useAccounts()} label="accounts">
      {(accounts) => (
        <AccountsView
          accounts={accounts}
          forOffice={role !== 'Dealer'}
          canSetStatus={!drm}
          users={users}
          actions={<AddAccountButton disabled={drm} />}
          onSetStatus={setStatus.mutateAsync}
          onTransfer={transfer.mutateAsync}
        />
      )}
    </QueryState>
  )
}
