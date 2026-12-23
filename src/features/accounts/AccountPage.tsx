import { Navigate, useLocation, useParams, useSearchParams } from 'react-router'
import { AccountScreen } from './AccountScreen'
import { tabFor } from './accountTabs'

/**
 * /accounts/:accountNumber/:tab?site=:siteNumber. Older addresses go to their tab; anything else to
 * Details. Without a site, or with one the account doesn't have, the page picks one. &edit=true opens
 * the site's details for editing, in place.
 */
export function AccountPage() {
  const { accountNumber = '', tab: named } = useParams()
  const { search } = useLocation()
  const [params] = useSearchParams()
  const tab = tabFor(named)
  if (!tab || tab !== named)
    return <Navigate to={`/accounts/${accountNumber}/${tab ?? 'details'}${search}`} replace />
  return (
    <AccountScreen
      accountNumber={accountNumber}
      tab={tab}
      site={params.get('site')}
      editing={params.has('edit')}
    />
  )
}
