import type { Account } from '../../api/types'
import { NameList } from '../../components/data'

/** The accounts an action will change. */
export function AccountNames({ accounts }: { accounts: Account[] }) {
  return <NameList label="Accounts" items={accounts.map((a) => ({ id: a.accountNumber, name: a.name }))} />
}
