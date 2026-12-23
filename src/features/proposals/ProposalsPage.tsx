import { useAccounts } from '../../api/accounts'
import { useProposals } from '../../api/proposals'
import { QueryState } from '../../components/data'
import { useRole } from '../auth/signedInUser'
import { useOrderOffice } from '../orders/useOrderOffice'
import { OfficeProposalsView } from './OfficeProposalsView'
import { ProposalsView } from './ProposalsView'
import { useProposalOffice } from './useProposalOffice'

export function ProposalsPage() {
  return useRole() === 'Dealer' ? <DealerProposals /> : <OfficeProposals />
}

function DealerProposals() {
  return (
    <QueryState query={useProposals()} label="proposals">
      {(proposals) => <ProposalsView proposals={proposals} />}
    </QueryState>
  )
}

function OfficeProposals() {
  const role = useRole()
  const { office, windows } = useOrderOffice()
  const { proposalOffice, windows: proposalWindows } = useProposalOffice()
  const accounts = useAccounts().data ?? []
  const inactive = accounts.filter((a) => a.status !== 'Active').map((a) => a.accountNumber)
  return (
    <>
      <QueryState query={useProposals()} label="proposals">
        {(proposals) => (
          <OfficeProposalsView
            proposals={proposals}
            inactiveAccounts={new Set(inactive)}
            office={office}
            proposalOffice={proposalOffice}
            readOnly={role === 'DRM'}
          />
        )}
      </QueryState>
      {windows}
      {proposalWindows}
    </>
  )
}
