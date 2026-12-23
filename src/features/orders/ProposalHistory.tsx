import { useAccount } from '../../api/accounts'
import type { Order } from '../../api/types'
import { HistoryDialog, QueryState } from '../../components/data'

/** Whose history to show: an order, or a proposal that has none yet. */
export type HistoryOf = Pick<Order, 'accountNumber' | 'proposalNumber'>

/** The account's activity that names the proposal. */
export function ProposalHistory({ record, onClose }: { record: HistoryOf; onClose: () => void }) {
  return (
    <QueryState query={useAccount(record.accountNumber)} label="the history">
      {({ activity }) => (
        <HistoryDialog
          title={`Proposal History ${record.proposalNumber}`}
          events={activity
            .filter((a) => a.activity.includes(record.proposalNumber))
            .map((a) => ({ activity: a.activity, on: a.modifiedOn, by: a.modifiedBy }))}
          onClose={onClose}
        />
      )}
    </QueryState>
  )
}
