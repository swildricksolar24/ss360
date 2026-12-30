import { Navigate, useParams, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useAddProposal, useGeneratePlans, useProposalSetup } from '../../api/proposals'
import { useSendDesignRequest, useSendSurveyRequest } from '../../api/requests'
import type { AccountDetail, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { accountPath } from '../../lib/paths'
import { useRole } from '../auth/signedInUser'
import { siteToOpen } from '../accounts/accountSites'
import { InternalNotes } from './InternalNotes'
import { NewProposalView } from './NewProposalView'
import { kindNamed } from './proposalKinds'

/** /accounts/:accountNumber/proposals/new?site=:siteNumber&type=:type. Picks a site the way the account page does. The type comes from the Add Proposal window; without one it's Solar. */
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
  const generate = useGeneratePlans()
  const designRequest = useSendDesignRequest(account.accountNumber)
  const surveyRequest = useSendSurveyRequest(account.accountNumber)
  const role = useRole()
  const [params] = useSearchParams()
  return (
    <QueryState query={useProposalSetup(account.accountNumber, site.siteNumber)} label="the proposal form">
      {(setup) => (
        <NewProposalView
          account={account}
          site={site}
          setup={setup}
          startKind={kindNamed(params.get('type'))?.value}
          backTo={accountPath(
            account.accountNumber,
            'proposals',
            sites.length > 1 ? site.siteNumber : undefined,
          )}
          notes={<InternalNotes accountNumber={account.accountNumber} siteNumber={site.siteNumber} />}
          onSave={add.mutateAsync}
          onDesignRequest={role === 'Dealer' ? designRequest.mutateAsync : undefined}
          onSurveyRequest={surveyRequest.mutateAsync}
          onGenerate={generate.mutateAsync}
        />
      )}
    </QueryState>
  )
}
