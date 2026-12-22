import { Navigate, useParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useProposalActions, useProposalSetup, useSavedProposal } from '../../api/proposals'
import { useSendDesignRequest, useSendSurveyRequest } from '../../api/requests'
import type { Account, SavedProposal, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { accountPath, proposalPath } from '../../lib/paths'
import { NewProposalView } from './NewProposalView'
import { isOpen } from './savedProposal'
import { SavedProposalView } from './SavedProposalView'

interface Loaded {
  account: Account
  site: Site
  saved: SavedProposal
}

/** /accounts/:accountNumber/proposals/:proposalNumber, and /edit under it for the form. */
export function SavedProposalPage({ edit = false }: { edit?: boolean }) {
  const { accountNumber = '', proposalNumber = '' } = useParams()
  const proposal = useSavedProposal(proposalNumber)
  return (
    <QueryState query={useAccount(accountNumber)} label="this account">
      {({ account, sites }) => (
        <QueryState query={proposal} label="this proposal">
          {(saved) => {
            const site = sites.find((s) => s.siteNumber === saved.proposal.siteNumber)
            if (!site) return <Navigate to={accountPath(accountNumber, 'proposals')} replace />
            const Page = edit ? Edit : Read
            return <Page key={proposalNumber} account={account} site={site} saved={saved} />
          }}
        </QueryState>
      )}
    </QueryState>
  )
}

function Read({ account, site, saved }: Loaded) {
  return (
    <SavedProposalView
      saved={saved}
      account={account}
      site={site}
      actions={useProposalActions(saved.proposal.proposalNumber)}
      onDesignRequest={useSendDesignRequest(account.accountNumber).mutateAsync}
      onSurveyRequest={useSendSurveyRequest(account.accountNumber).mutateAsync}
    />
  )
}

function Edit({ account, site, saved }: Loaded) {
  const { saveContent } = useProposalActions(saved.proposal.proposalNumber)
  const page = proposalPath(saved.proposal)
  const setup = useProposalSetup(account.accountNumber, site.siteNumber)
  // Accepted and canceled proposals can't change.
  if (!isOpen(saved.proposal)) return <Navigate to={page} replace />
  return (
    <QueryState query={setup} label="the proposal form">
      {(loaded) => (
        <NewProposalView
          customer={account.name}
          site={site}
          setup={loaded}
          editing={saved}
          backTo={page}
          onSave={async (content) => (await saveContent(content)).proposal}
        />
      )}
    </QueryState>
  )
}
