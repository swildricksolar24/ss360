import { Navigate, useLocation, useParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useProposalActions, useProposalSetup, useSavedProposal } from '../../api/proposals'
import type { Account, SavedProposal, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { accountPath } from '../../lib/paths'
import { useRole } from '../auth/signedInUser'
import { useOrderOffice } from '../orders/useOrderOffice'
import { AccountScreen } from '../accounts/AccountScreen'
import { filesOfSaved } from './useProposalFiles'
import { isOpen } from './savedProposal'
import { InternalNotes } from './InternalNotes'
import { ProposalFiles } from './ProposalFiles'
import { SavedProposalView } from './SavedProposalView'

interface Loaded {
  account: Account
  site: Site
  saved: SavedProposal
  contactEmails: string[]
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
        content: <Load key={proposalNumber} />,
        // A proposal has a card of its own at the top, which also says whose it is.
        card: <></>,
      }}
    />
  )
}

/** Editing a proposal used to be its own page (…/edit). Old links open the proposal, which is always open to change. */
export function EditProposalRedirect() {
  const { pathname } = useLocation()
  return <Navigate to={pathname.replace(/\/edit\/?$/, '')} replace />
}

function Load() {
  const { accountNumber = '', proposalNumber = '' } = useParams()
  const proposal = useSavedProposal(proposalNumber)
  return (
    <QueryState query={useAccount(accountNumber)} label="this account">
      {({ account, sites, contacts }) => (
        <QueryState query={proposal} label="this proposal">
          {(saved) => {
            const site = sites.find((s) => s.siteNumber === saved.proposal.siteNumber)
            if (!site) return <Navigate to={accountPath(accountNumber, 'proposals')} replace />
            return (
              <OneProposal
                key={proposalNumber}
                account={account}
                site={site}
                saved={saved}
                contactEmails={[...new Set([account.email, ...contacts.map((c) => c.email)])].filter(Boolean)}
              />
            )
          }}
        </QueryState>
      )}
    </QueryState>
  )
}

function OneProposal({ account, site, saved, contactEmails }: Loaded) {
  const actions = useProposalActions(saved.proposal.proposalNumber)
  const setup = useProposalSetup(account.accountNumber, site.siteNumber, isOpen(saved.proposal))
  const role = useRole()
  const { office, windows } = useOrderOffice()
  // The page is the form while it can change, so it needs what's on offer first.
  if (isOpen(saved.proposal) && !setup.data)
    return (
      <QueryState query={setup} label="this proposal">
        {() => null}
      </QueryState>
    )
  return (
    <>
      <SavedProposalView
        saved={saved}
        account={account}
        site={site}
        actions={actions}
        contactEmails={contactEmails}
        notes={<InternalNotes {...saved.proposal} />}
        files={
          <ProposalFiles
            accountNumber={account.accountNumber}
            source={filesOfSaved(saved, account.name, actions)}
          />
        }
        office={
          role === 'Dealer'
            ? undefined
            : {
                onHistory: () => office.proposalHistory(saved.proposal),
                isDrm: role === 'DRM',
              }
        }
        setup={setup.data}
      />
      {windows}
    </>
  )
}
