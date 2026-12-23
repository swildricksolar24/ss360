import type { FilterField } from '../../components/data'

/** What every list on the office's and the DRM's dashboards has in common. */
export const queueTable = {
  emptyText: 'No records available',
  rowLines: 2 as const,
  pageSizes: [50, 100],
}
export const byProposal = (r: { proposalNumber: string }) => r.proposalNumber

/** A DRM's lists can be narrowed to one of their dealers or reps, as on live. */
export const dealerAndRep: FilterField<{ dealer: string; accountRep: string }>[] = [
  { label: 'Dealer', value: (r) => r.dealer },
  { label: 'Account Rep', value: (r) => r.accountRep },
]
