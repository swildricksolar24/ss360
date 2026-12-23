import { useNavigate } from 'react-router'
import type { Order, ProposalToAccept } from '../../api/types'
import {
  ActionsMenu,
  DataTable,
  TableLink,
  useNotYetBuilt,
  useSelectFilters,
  type Column,
  type FilterField,
} from '../../components/data'
import { pendingOrderPath, proposalPath } from '../../lib/paths'
import { documentsSent, officeColumns } from '../orders/orderColumns'
import type { OrderOffice } from '../orders/useOrderOffice'
import type { ProposalOffice } from '../proposals/useProposalOffice'
import { byProposal, queueTable } from './queueTable'

export interface QueueTableProps<T> {
  label: string
  tableId: string
  rows: T[]
  office: Pick<OrderOffice, 'proposalHistory'>
  proposalOffice: ProposalOffice
  filterBy?: FilterField<T>[]
}

const submitColumns: Column<Order>[] = [
  officeColumns.dealer,
  officeColumns.rep,
  {
    id: 'name',
    label: 'Account Name',
    width: 150,
    render: (o) => <TableLink to={pendingOrderPath(o)}>{o.name}</TableLink>,
    sortValue: (o) => o.name,
  },
  officeColumns.accepted,
  officeColumns.agreement,
  officeColumns.utility,
]
const readyColumn: Column<Order> = { ...officeColumns.ready, label: 'Order' }

interface ToSubmitProps extends QueueTableProps<Order> {
  /** The names of the actions that send the documents, on lists that have them. */
  sending?: { agreement: string; utilityPacket: string }
  /** Whether each order is ready to submit. Left out where none are. */
  withReady?: boolean
}

/** Accepted proposals whose order hasn't been submitted. */
export function ToSubmit({
  label,
  tableId,
  rows,
  office,
  proposalOffice,
  filterBy = [],
  sending,
  withReady = true,
}: ToSubmitProps) {
  const navigate = useNavigate()
  const picks = useSelectFilters(rows, filterBy)
  return (
    <DataTable
      {...queueTable}
      getRowId={byProposal}
      tableId={tableId}
      label={label}
      columns={withReady ? [...submitColumns, readyColumn] : submitColumns}
      rows={picks.rows}
      allRows={rows}
      filters={filterBy.length > 0 && picks.filters}
      filtersActive={picks.active}
      onClearFilters={picks.clear}
      initialSort={{ columnId: 'accepted', direction: 'desc' }}
      rowActions={{
        width: 56,
        render: (o) => (
          <ActionsMenu
            dots
            label={`Actions for ${o.proposalNumber}`}
            actions={[
              ...(sending
                ? [
                    {
                      label: sending.agreement,
                      onSelect: () => proposalOffice.sendDocument(o.proposalNumber, 'agreement'),
                      disabled: o.agreement === 'Signed',
                    },
                    {
                      label: sending.utilityPacket,
                      onSelect: () => proposalOffice.sendDocument(o.proposalNumber, 'utilityPacket'),
                      disabled: o.utilityPacket === 'Signed',
                    },
                  ]
                : []),
              {
                label: 'Submit Order',
                onSelect: () => proposalOffice.submitOrder(o.proposalNumber),
                disabled: !documentsSent(o),
              },
              { label: 'Cancel Proposal', onSelect: () => proposalOffice.cancel(o.proposalNumber) },
              { label: 'View Proposal', onSelect: () => void navigate(proposalPath(o)) },
              { label: 'View Proposal History', onSelect: () => office.proposalHistory(o) },
            ]}
          />
        ),
      }}
    />
  )
}

const acceptColumns: Column<ProposalToAccept>[] = [
  { id: 'dealer', label: 'Dealer', width: 190, render: (p) => p.dealer, sortValue: (p) => p.dealer },
  {
    id: 'rep',
    label: 'Account Rep',
    width: 124,
    render: (p) => p.accountRep,
    sortValue: (p) => p.accountRep,
  },
  {
    id: 'name',
    label: 'Account Name',
    width: 150,
    render: (p) => <TableLink to={proposalPath(p)}>{p.name}</TableLink>,
    sortValue: (p) => p.name,
  },
  { id: 'plan', label: 'Plan Name', width: 220, render: (p) => p.planName, sortValue: (p) => p.planName },
  { id: 'type', label: 'Type', width: 92, render: (p) => p.type, sortValue: (p) => p.type },
]

/** Proposals the customer agreed to, which the rep still has to accept. */
export function ToAccept({
  label,
  tableId,
  rows,
  office,
  proposalOffice,
  filterBy = [],
}: QueueTableProps<ProposalToAccept>) {
  const navigate = useNavigate()
  const picks = useSelectFilters(rows, filterBy)
  const { show, notice } = useNotYetBuilt()
  return (
    <>
      <DataTable
        {...queueTable}
        getRowId={byProposal}
        tableId={tableId}
        label={label}
        columns={acceptColumns}
        rows={picks.rows}
        allRows={rows}
        filters={filterBy.length > 0 && picks.filters}
        filtersActive={picks.active}
        onClearFilters={picks.clear}
        initialSort={{ columnId: 'name', direction: 'asc' }}
        rowActions={{
          width: 56,
          render: (p) => (
            <ActionsMenu
              dots
              label={`Actions for ${p.proposalNumber}`}
              actions={[
                { label: 'Manually Accept', onSelect: () => proposalOffice.accept(p.proposalNumber) },
                { label: 'Unlock Proposal', onSelect: () => show('Unlock Proposal') },
                { label: 'View Proposal', onSelect: () => void navigate(proposalPath(p)) },
                { label: 'View Proposal History', onSelect: () => office.proposalHistory(p) },
              ]}
            />
          ),
        }}
      />
      {notice}
    </>
  )
}
