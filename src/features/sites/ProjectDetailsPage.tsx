import { Navigate, useParams, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { findAreaChoices, findUtilities, useProjectDetails, useSaveProjectDetails } from '../../api/sites'
import type { AccountDetail, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { accountPath } from '../../lib/paths'
import { siteToOpen } from '../accounts/accountSites'
import { ProjectDetailsView } from './ProjectDetailsView'

/** /accounts/:accountNumber/details/edit?site=:siteNumber. Picks a site the way the account page does. */
export function ProjectDetailsPage() {
  const { accountNumber = '' } = useParams()
  const [params] = useSearchParams()
  return (
    <QueryState query={useAccount(accountNumber)} label="this account">
      {(account) => {
        const wanted = params.get('site') ?? siteToOpen(account)
        const site = account.sites.find((s) => s.siteNumber === wanted)
        return site ? (
          <SiteDetails key={site.siteNumber} account={account} site={site} />
        ) : (
          <Navigate to={accountPath(accountNumber, 'details')} replace />
        )
      }}
    </QueryState>
  )
}

function SiteDetails({
  account: { account, contacts, sites },
  site,
}: {
  account: AccountDetail
  site: Site
}) {
  const save = useSaveProjectDetails(account.accountNumber, site.siteNumber)
  return (
    <QueryState
      query={useProjectDetails(account.accountNumber, site.siteNumber)}
      label="this site's project details"
    >
      {(details) => (
        <ProjectDetailsView
          customer={account.name}
          site={site}
          details={details}
          signees={[
            { name: account.name, email: account.email, title: account.title },
            ...contacts.map((c) => ({ name: c.name, email: c.email, title: null })),
          ]}
          backTo={accountPath(
            account.accountNumber,
            'details',
            sites.length > 1 ? site.siteNumber : undefined,
          )}
          findUtilities={findUtilities}
          findAreaChoices={findAreaChoices}
          onSave={save.mutateAsync}
        />
      )}
    </QueryState>
  )
}
