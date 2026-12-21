import { useProposals } from '../../api/proposals'
import { QueryState } from '../../components/data'
import { ProposalsView } from './ProposalsView'

export function ProposalsPage() {
  return (
    <QueryState query={useProposals()} label="proposals">
      {(proposals) => <ProposalsView proposals={proposals} />}
    </QueryState>
  )
}
