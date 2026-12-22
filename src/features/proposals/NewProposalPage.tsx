import { Navigate, useParams, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useAddProposal, useProposalSetup } from '../../api/proposals'
import type { AccountDetail, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { accountPath } from '../../lib/paths'
import { siteToOpen } from '../accounts/accountSites'
import { NewProposalView } from './NewProposalView'

/** /accounts/:accountNumber/proposals/new?site=:siteNumber. Picks a site the way the account page does. */
export function NewProposalPage() {
  const { accountNumber = '' } = useParams()
  const [params] = useSearchParams()
  return (
    <QueryState query={useAccount(accountNumber)} label="this account">
      {(account) => {
        const wanted = params.get('site') ?? siteToOpen(account)
        const site = account.sites.find((s) => s.siteNumber === wanted)
        return site ? (
          <SiteProposal key={site.siteNumber} account={account} site={site} />
        ) : (
          <Navigate to={accountPath(accountNumber, 'proposals')} replace />
        )
      }}
    </QueryState>
  )
}

function SiteProposal({ account: { account, sites }, site }: { account: AccountDetail; site: Site }) {
  const add = useAddProposal(account.accountNumber, site.siteNumber)
  return (
    <QueryState query={useProposalSetup(account.accountNumber, site.siteNumber)} label="the proposal form">
      {(setup) => (
        <NewProposalView
          customer={account.name}
          site={site}
          setup={setup}
          backTo={accountPath(
            account.accountNumber,
            'proposals',
            sites.length > 1 ? site.siteNumber : undefined,
          )}
          onSave={add.mutateAsync}
        />
      )}
    </QueryState>
  )
}
