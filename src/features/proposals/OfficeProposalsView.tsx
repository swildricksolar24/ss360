import { useNavigate } from 'react-router'
import type { Proposal } from '../../api/types'
import {
  ActionsMenu,
  DataTable,
  ListPage,
  useNotYetBuilt,
  type Column,
  type TableFilter,
} from '../../components/data'
import { proposalPath } from '../../lib/paths'
import type { OrderOffice } from '../orders/useOrderOffice'
import { proposalColumns, proposalFilters } from './proposalColumns'
import { canHide, hideActions, type ProposalListProps } from './useHideProposal'
import type { ProposalOffice } from './useProposalOffice'

/** Live's columns for the office, in its order. */
const columns: Column<Proposal>[] = (
  [
    ['number'],
    ['rep'],
    ['type'],
    ['status'],
    ['proposalName'],
    ['design'],
    ['agreement'],
    ['utility'],
    ['order'],
    ['modified'],
    ['name', true],
  ] as const
).map(([id, hidden]) => ({
  ...proposalColumns.find((c) => c.id === id)!,
  defaultHidden: hidden ?? false,
  defaultFrozen: id === 'number',
}))

export interface OfficeProposalsViewProps extends ProposalListProps {
  /** The numbers of accounts that aren't active. */
  inactiveAccounts: ReadonlySet<string>
  office: OrderOffice
  proposalOffice: ProposalOffice
  /** For a DRM: on live, this list only opens a proposal and its history. The rest is done in the account. */
  readOnly?: boolean
}

/** Every dealer's proposals, with what the office can do to each. */
export function OfficeProposalsView({
  proposals,
  inactiveAccounts,
  office,
  proposalOffice,
  onHide,
  selected,
  onSelectedChange,
  readOnly = false,
}: OfficeProposalsViewProps) {
  const navigate = useNavigate()
  const { show, notice } = useNotYetBuilt()
  // Live starts on the active accounts' proposals.
  const filterGroups: TableFilter<Proposal>[] = [
    ...proposalFilters.slice(0, 3),
    {
      id: 'accounts',
      label: 'Accounts',
      choices: [
        { label: 'Active Accounts', test: (p) => !inactiveAccounts.has(p.accountNumber) },
        { label: 'Inactive Accounts', test: (p) => inactiveAccounts.has(p.accountNumber) },
        { label: 'All Accounts', test: () => true },
      ],
    },
    ...proposalFilters.slice(3),
  ]
  return (
    <ListPage title="Proposals">
      <DataTable
        tools="above"
        fillHeight
        filterGroups={filterGroups}
        rowOpensLink
        selectAll
        label="Proposals"
        columns={columns}
        rows={proposals}
        selected={selected}
        onSelectedChange={onSelectedChange}
        tableId="office-proposals"
        getRowId={(p) => p.proposalNumber}
        searchText={(p) => `${p.proposalNumber} ${p.name} ${p.proposalName} ${p.accountRep}`}
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        {...(!readOnly && hideActions({ proposals, onHide, selected, onSelectedChange }))}
        rowActions={{
          width: 56,
          render: (p) => {
            const waiting = !readOnly && p.status === 'Accepted' && p.orderStatus === 'Pending Submission'
            return (
              <ActionsMenu
                dots
                label={`Actions for ${p.proposalNumber}`}
                actions={[
                  {
                    label: 'Install Agreement',
                    onSelect: () => proposalOffice.sendDocument(p.proposalNumber, 'agreement'),
                    disabled: !waiting || p.agreement === 'Signed',
                  },
                  {
                    label: 'Utility Packet',
                    onSelect: () => proposalOffice.sendDocument(p.proposalNumber, 'utilityPacket'),
                    disabled: !waiting || p.utilityPacket === 'Signed',
                  },
                  {
                    label: 'Submit Order',
                    onSelect: () => proposalOffice.submitOrder(p.proposalNumber),
                    disabled: !waiting,
                  },
                  { label: 'Edit', onSelect: () => void navigate(proposalPath(p)), disabled: readOnly },
                  { label: 'Copy', onSelect: () => show('Copy Proposal'), disabled: readOnly },
                  {
                    label: 'Cancel',
                    onSelect: () => proposalOffice.cancel(p.proposalNumber),
                    disabled: readOnly || p.status === 'Canceled' || (p.orderStatus !== null && !waiting),
                  },
                  {
                    label: p.hidden ? 'Show' : 'Hide',
                    onSelect: () => onHide([p], !p.hidden),
                    disabled: readOnly || !canHide(p),
                  },
                  { label: 'History', onSelect: () => office.proposalHistory(p) },
                ]}
              />
            )
          },
        }}
      />
      {notice}
    </ListPage>
  )
}
