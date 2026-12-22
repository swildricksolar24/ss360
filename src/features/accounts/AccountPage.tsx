import { Navigate, useLocation, useParams, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useSendDesignRequest, useSendSurveyRequest } from '../../api/requests'
import { findUtilities, useAddSite, useProjectDetails } from '../../api/sites'
import type { AccountDetail, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { signeesOf } from '../sites/signees'
import { siteToOpen } from './accountSites'
import { tabFor } from './accountTabs'
import { AccountView } from './AccountView'
import { ProjectDetailsCards } from './ProjectDetailsCards'

/**
 * /accounts/:accountNumber/:tab?site=:siteNumber. Older addresses go to their tab; anything else to
 * Details. Without a site, or with one the account doesn't have, the page picks one.
 */
export function AccountPage() {
  const { accountNumber = '', tab: named } = useParams()
  const { search } = useLocation()
  const [params] = useSearchParams()
  const query = useAccount(accountNumber)
  const designRequest = useSendDesignRequest(accountNumber)
  const surveyRequest = useSendSurveyRequest(accountNumber)
  const addSite = useAddSite(accountNumber)
  const tab = tabFor(named)
  if (!tab || tab !== named)
    return <Navigate to={`/accounts/${accountNumber}/${tab ?? 'details'}${search}`} replace />
  return (
    <QueryState query={query} label="this account">
      {(detail) => {
        const site = detail.sites.find((s) => s.siteNumber === params.get('site'))
        return (
          <AccountView
            detail={detail}
            tab={tab}
            onDesignRequest={designRequest.mutateAsync}
            onSurveyRequest={surveyRequest.mutateAsync}
            findUtilities={findUtilities}
            onAddSite={addSite.mutateAsync}
            siteNumber={site?.siteNumber ?? siteToOpen(detail)}
            projectDetails={(shown) => (
              <SiteProjectDetails key={shown.siteNumber} account={detail} site={shown} />
            )}
          />
        )
      }}
    </QueryState>
  )
}

function SiteProjectDetails({ account, site }: { account: AccountDetail; site: Site }) {
  return (
    <QueryState
      query={useProjectDetails(account.account.accountNumber, site.siteNumber)}
      label="this site's details"
    >
      {(details) => <ProjectDetailsCards details={details} signees={signeesOf(account)} />}
    </QueryState>
  )
}
