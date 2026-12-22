import { Navigate, useLocation, useParams, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useSendDesignRequest, useSendSurveyRequest } from '../../api/requests'
import { findUtilities, useAddSite } from '../../api/sites'
import { QueryState } from '../../components/data'
import { siteToOpen } from './accountSites'
import { sectionFor } from './accountTabs'
import { AccountView } from './AccountView'

/**
 * /accounts/:accountNumber/:section?site=:siteNumber. Old tab names go to their section; anything
 * else to the top. Without a site, or with one the account doesn't have, the page picks one.
 */
export function AccountPage() {
  const { accountNumber = '', tab } = useParams()
  const { search } = useLocation()
  const [params] = useSearchParams()
  const query = useAccount(accountNumber)
  const designRequest = useSendDesignRequest(accountNumber)
  const surveyRequest = useSendSurveyRequest(accountNumber)
  const addSite = useAddSite(accountNumber)
  const section = sectionFor(tab)
  if (!section || section !== tab)
    return <Navigate to={`/accounts/${accountNumber}/${section ?? 'overview'}${search}`} replace />
  return (
    <QueryState query={query} label="this account">
      {(detail) => {
        const named = detail.sites.find((s) => s.siteNumber === params.get('site'))
        return (
          <AccountView
            detail={detail}
            section={section}
            onDesignRequest={designRequest.mutateAsync}
            onSurveyRequest={surveyRequest.mutateAsync}
            findUtilities={findUtilities}
            onAddSite={addSite.mutateAsync}
            siteNumber={named?.siteNumber ?? siteToOpen(detail)}
          />
        )
      }}
    </QueryState>
  )
}
