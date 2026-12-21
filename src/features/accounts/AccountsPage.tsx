import { useAccounts } from '../../api/accounts'
import { QueryState } from '../../components/data'
import { AccountsView } from './AccountsView'

export function AccountsPage() {
  return (
    <QueryState query={useAccounts()} label="accounts">
      {(accounts) => <AccountsView accounts={accounts} />}
    </QueryState>
  )
}
