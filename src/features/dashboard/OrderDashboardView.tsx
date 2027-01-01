import SearchIcon from '@mui/icons-material/Search'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { OfficeDashboard, Order } from '../../api/types'
import { ActionsMenu, DataTable, TableLink, useSelectFilters, type Column } from '../../components/data'
import { orderPath } from '../../lib/paths'
import { layout } from '../../theme'
import { officeColumns, orderMenu, unassigned } from '../orders/orderColumns'
import type { OrderOffice } from '../orders/useOrderOffice'
import type { ProposalOffice } from '../proposals/useProposalOffice'
import { QueueBoard, type Queue } from './QueueBoard'
import { byProposal, queueTable } from './queueTable'
import { ToAccept, ToSubmit } from './queueTables'

type QueueId = 'pendingReview' | 'underReview' | 'attention' | 'pendingSubmission' | 'manualAccept'

/** Live's cards, in its order and words. */
const queues: { id: QueueId; label: string; description: string; status?: Order['orderStatus'] }[] = [
  {
    id: 'pendingReview',
    label: 'Orders Pending Review',
    description:
      'Orders that have been submitted but are not yet assigned to a processor, or no verification questions have been answered.',
    status: 'Pending Review',
  },
  {
    id: 'underReview',
    label: 'Orders Under Review',
    description:
      'Orders that have been assigned and have had at least 1 verification question answered, but the Order Status is not Approved or Canceled.',
    status: 'Under Review',
  },
  {
    id: 'attention',
    label: 'Orders Require Attention',
    description:
      "There is an issue with either the Documents or Engineering that requires the Sales Rep's attention for the order to be approved.",
    status: 'Attention Required',
  },
  {
    id: 'pendingSubmission',
    label: 'Orders Pending Submission',
    description:
      'Accepted proposals whose order has not been submitted for processing. The documents can be sent before or after.',
  },
  {
    id: 'manualAccept',
    label: 'Proposals must be manually accepted',
    description:
      'The customer has accepted the proposal on their end, but it must be “manually accepted” by the Sales Rep in order to proceed.',
  },
]

export interface OrderDashboardViewProps {
  data: OfficeDashboard
  office: OrderOffice
  proposalOffice: ProposalOffice
}

/** The office's home: search, five counts that pick the list, and the list itself. */
export function OrderDashboardView({ data, office, proposalOffice }: OrderDashboardViewProps) {
  const [search, setSearch] = useState('')
  const needle = search.trim().toLowerCase()
  // Searching narrows the counts too, which shows which list a customer is in.
  const found = <T extends Pick<Order, 'name' | 'accountRep' | 'proposalNumber' | 'dealer'>>(rows: T[]) =>
    rows.filter((r) =>
      `${r.name} ${r.accountRep} ${r.proposalNumber} ${r.dealer}`.toLowerCase().includes(needle),
    )
  const orders = found(data.orders)
  const toAccept = found(data.toAccept)

  const board = queues.map(({ status, ...queue }): Queue => {
    if (queue.id === 'manualAccept')
      return {
        ...queue,
        value: toAccept.length,
        table: (
          <ToAccept
            label={queue.label}
            tableId="office-dashboard-accept"
            rows={toAccept}
            office={office}
            proposalOffice={proposalOffice}
          />
        ),
      }
    const rows = orders.filter((o) => o.orderStatus === (status ?? 'Pending Submission'))
    return {
      ...queue,
      value: rows.length,
      table: status ? (
        <ToReview label={queue.label} rows={rows} office={office} />
      ) : (
        <ToSubmit
          label={queue.label}
          tableId="office-dashboard-submit"
          rows={rows}
          office={office}
          proposalOffice={proposalOffice}
          sending={{ agreement: 'Send Install Agreement', utilityPacket: 'Send Utility Packet' }}
        />
      ),
    }
  })

  return (
    <QueueBoard
      search={
        <TextField
          size="small"
          type="search"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ maxWidth: layout.dashboardSearchMaxWidth }}
          slotProps={{
            htmlInput: { 'aria-label': 'Search the dashboard' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      }
      queues={board}
    />
  )
}

const reviewColumns: Column<Order>[] = [
  {
    id: 'name',
    label: 'Account Name',
    width: 150,
    render: (o) => <TableLink to={orderPath(o)}>{o.name}</TableLink>,
    sortValue: (o) => o.name,
  },
  officeColumns.rep,
  // Wide enough for the date and time on one line beside the fixes.
  { ...officeColumns.submitted, label: 'Submitted On', width: 172 },
  { ...officeColumns.processor, label: 'Processor Name' },
  officeColumns.documents,
  officeColumns.engineering,
]
const withFixes = [...reviewColumns, officeColumns.fixes]

function ToReview({ label, rows, office }: { label: string; rows: Order[]; office: OrderOffice }) {
  const navigate = useNavigate()
  const picks = useSelectFilters(rows, [
    { label: 'Account Rep', value: (o) => o.accountRep },
    { label: 'Processor', value: (o) => o.processor, none: unassigned },
    { label: 'Document', value: (o) => o.documentStatus },
    { label: 'Engineering', value: (o) => o.engineeringStatus },
  ])
  return (
    <DataTable
      {...queueTable}
      getRowId={byProposal}
      tableId="office-dashboard-review"
      label={label}
      // Only once some were sent back: how far the dealer is, or what came back fixed.
      columns={rows.some((o) => o.fixes.length) ? withFixes : reviewColumns}
      rows={picks.rows}
      allRows={rows}
      initialSort={{ columnId: 'submitted', direction: 'desc' }}
      filters={picks.filters}
      filtersActive={picks.active}
      onClearFilters={picks.clear}
      rowActions={{
        width: 56,
        render: (o) => (
          <ActionsMenu
            dots
            label={`Actions for ${o.proposalNumber}`}
            actions={[
              orderMenu.assign(o, office),
              { label: 'View Order', onSelect: () => void navigate(orderPath(o)) },
              { label: 'View Proposal History', onSelect: () => office.proposalHistory(o) },
              orderMenu.cancel(o, office),
            ]}
          />
        ),
      }}
    />
  )
}
