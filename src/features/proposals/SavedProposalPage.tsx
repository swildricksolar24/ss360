import type { ReactNode } from 'react'
import { Navigate, useLocation, useParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useProposalActions, useProposalSetup, useSavedProposal } from '../../api/proposals'
import { useSendDesignRequest } from '../../api/requests'
import type { Account, SavedProposal, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { accountPath, proposalPath } from '../../lib/paths'
import { useRole } from '../auth/signedInUser'
import { useOrderOffice } from '../orders/useOrderOffice'
import { AccountScreen } from '../accounts/AccountScreen'
import { NewProposalView } from './NewProposalView'
import { isOpen } from './savedProposal'
import { SavedProposalView } from './SavedProposalView'

interface Loaded {
  account: Account
  site: Site
  saved: SavedProposal
}

/** /accounts/:accountNumber/proposals/:proposalNumber. A proposal opens inside its account. */
export function SavedProposalPage() {
  const { accountNumber = '', proposalNumber = '' } = useParams()
  return (
    <AccountScreen
      accountNumber={accountNumber}
      tab="proposals"
      record={{
        proposalNumber,
        content: <Load key={proposalNumber} Page={Read} />,
        // A proposal has a card of its own at the top, which also says whose it is.
        card: <></>,
      }}
    />
  )
}

/** /edit under it: the proposal form, which has the page to itself, as Add Proposal does. */
export function EditProposalPage() {
  return <Load Page={Edit} />
}

function Load({ Page }: { Page: (loaded: Loaded) => ReactNode }) {
  const { accountNumber = '', proposalNumber = '' } = useParams()
  const proposal = useSavedProposal(proposalNumber)
  return (
    <QueryState query={useAccount(accountNumber)} label="this account">
      {({ account, sites }) => (
        <QueryState query={proposal} label="this proposal">
          {(saved) => {
            const site = sites.find((s) => s.siteNumber === saved.proposal.siteNumber)
            if (!site) return <Navigate to={accountPath(accountNumber, 'proposals')} replace />
            return <Page key={proposalNumber} account={account} site={site} saved={saved} />
          }}
        </QueryState>
      )}
    </QueryState>
  )
}

function Read({ account, site, saved }: Loaded) {
  const actions = useProposalActions(saved.proposal.proposalNumber)
  const setup = useProposalSetup(account.accountNumber, site.siteNumber, isOpen(saved.proposal))
  const role = useRole()
  const { office, windows } = useOrderOffice()
  return (
    <>
      <SavedProposalView
        saved={saved}
        account={account}
        site={site}
        actions={actions}
        office={
          role === 'Dealer'
            ? undefined
            : {
                onHistory: () => office.proposalHistory(saved.proposal),
                isDrm: role === 'DRM',
              }
        }
        planChoices={setup.data?.system.choices.plans}
        // Usually here by the time it's needed. If it failed, asking for it tries again.
        loadSetup={async () => setup.data ?? (await setup.refetch({ throwOnError: true })).data!}
      />
      {windows}
    </>
  )
}

function Edit({ account, site, saved }: Loaded) {
  const { saveContent, generatePlans } = useProposalActions(saved.proposal.proposalNumber)
  const page = proposalPath(saved.proposal)
  const designRequest = useSendDesignRequest(account.accountNumber)
  const role = useRole()
  const { state } = useLocation()
  const setup = useProposalSetup(account.accountNumber, site.siteNumber)
  // Accepted and canceled proposals can't change.
  if (!isOpen(saved.proposal)) return <Navigate to={page} replace />
  return (
    <QueryState query={setup} label="the proposal form">
      {(loaded) => (
        <NewProposalView
          account={account}
          site={site}
          setup={loaded}
          editing={saved}
          backTo={page}
          onSave={async (content) => (await saveContent(content)).proposal}
          startOnType={(state as { changeType?: boolean } | null)?.changeType}
          onDesignRequest={role === 'Dealer' ? designRequest.mutateAsync : undefined}
          onGenerate={generatePlans}
        />
      )}
    </QueryState>
  )
}
