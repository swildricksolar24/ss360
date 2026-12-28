import type { Proposal } from '../../api/types'
import { DataTable, ListPage } from '../../components/data'
import { proposalColumns, proposalFilters } from './proposalColumns'

/** Every proposal, with the tools over the list: search, Filter (status, order, rep, date) and Sort. */
export function ProposalsView({ proposals }: { proposals: Proposal[] }) {
  return (
    <ListPage title="Proposals">
      <DataTable
        tools="above"
        fillHeight
        filterGroups={proposalFilters}
        rowOpensLink
        selectAll
        label="Proposals"
        columns={proposalColumns}
        rows={proposals}
        tableId="proposals"
        getRowId={(p) => p.proposalNumber}
        searchText={(p) => `${p.proposalNumber} ${p.name} ${p.proposalName} ${p.accountRep}`}
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
      />
    </ListPage>
  )
}
