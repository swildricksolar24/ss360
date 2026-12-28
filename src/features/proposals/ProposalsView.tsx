import HideIcon from '@mui/icons-material/VisibilityOffOutlined'
import ShowIcon from '@mui/icons-material/VisibilityOutlined'
import { DataTable, ListPage, RowButton } from '../../components/data'
import { proposalColumns, proposalFilters } from './proposalColumns'
import { canHide, hideActions, type ProposalListProps } from './useHideProposal'

/**
 * Every proposal, with the tools over the list: search, Filter (status, order, rep, date) and Sort.
 * Hidden ones only show once "Hidden" is picked in Filter.
 */
export function ProposalsView(props: ProposalListProps) {
  const { proposals, onHide, selected, onSelectedChange } = props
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
        selected={selected}
        onSelectedChange={onSelectedChange}
        {...hideActions(props)}
        rowActions={{
          width: 46,
          render: (p) => (
            <RowButton
              label={`${p.hidden ? 'Show' : 'Hide'} ${p.proposalNumber}`}
              tip={!canHide(p) ? "Accepted proposals can't be hidden" : p.hidden ? 'Show' : 'Hide'}
              disabled={!canHide(p)}
              onClick={() => onHide([p], !p.hidden)}
            >
              {p.hidden ? <ShowIcon fontSize="small" /> : <HideIcon fontSize="small" />}
            </RowButton>
          ),
        }}
        tableId="proposals"
        getRowId={(p) => p.proposalNumber}
        searchText={(p) => `${p.proposalNumber} ${p.name} ${p.proposalName} ${p.accountRep}`}
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
      />
    </ListPage>
  )
}
