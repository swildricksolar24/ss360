import { Navigate, useParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { QueryState } from '../../components/data'
import { sectionFor } from './accountTabs'
import { AccountView } from './AccountView'

/** /accounts/:accountNumber/:section. Old tab names go to their section; anything else to the top. */
export function AccountPage() {
  const { accountNumber = '', tab } = useParams()
  const query = useAccount(accountNumber)
  const section = sectionFor(tab)
  if (!section || section !== tab)
    return <Navigate to={`/accounts/${accountNumber}/${section ?? 'overview'}`} replace />
  return (
    <QueryState query={query} label="this account">
      {(detail) => <AccountView detail={detail} section={section} />}
    </QueryState>
  )
}
