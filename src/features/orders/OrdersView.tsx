import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Order } from '../../api/types'
import {
  DataTable,
  DateRangeFilter,
  emptyRange,
  inRange,
  PageHeader,
  PageTabs,
  StatusChip,
  TableLink,
  useSelectFilters,
  type Column,
  type DateRange,
} from '../../components/data'
import { formatDate } from '../../lib/format'
import { orderLinkPath } from '../../lib/paths'
import type { ProposalOffice } from '../proposals/useProposalOffice'
import { officeColumns, statusFilters } from './orderColumns'
import { PendingOrders } from './ProcessorOrdersView'
import type { OrderOffice } from './useOrderOffice'

/** The number, name and rep, first in both tables. Live calls a submitted order's number its agreement's. */
const whose = (numberLabel: string): Column<Order>[] => [
  {
    id: 'number',
    label: numberLabel,
    width: 160,
    // From here live opens an order on its commission.
    render: (o) => <TableLink to={orderLinkPath(o, 'commission')}>{o.proposalNumber}</TableLink>,
    sortValue: (o) => o.proposalNumber,
    defaultFrozen: true,
  },
  {
    id: 'name',
    label: 'Name',
    width: 126,
    render: (o) => o.name,
    sortValue: (o) => o.name,
    defaultFrozen: true,
  },
  {
    id: 'rep',
    label: 'Account Rep',
    width: 118,
    render: (o) => o.accountRep,
    sortValue: (o) => o.accountRep,
  },
]

const orderStatusColumn: Column<Order> = {
  id: 'status',
  label: 'Order Status',
  width: 170,
  render: (o) => <StatusChip label={o.orderStatus} />,
  sortValue: (o) => o.orderStatus,
}

/** Laid out like Accounts: number, name, details, then date and status. */
const pendingColumns: Column<Order>[] = [
  ...whose('Proposal #'),
  {
    id: 'agreement',
    label: 'Agreement',
    width: 112,
    render: (o) => <StatusChip label={o.agreement} />,
    sortValue: (o) => o.agreement,
  },
  {
    id: 'utility',
    label: 'Utility Packet',
    width: 130,
    render: (o) => <StatusChip label={o.utilityPacket} />,
    sortValue: (o) => o.utilityPacket,
  },
  {
    id: 'accepted',
    label: 'Accepted',
    width: 128,
    render: (o) => formatDate(o.acceptedOn),
    sortValue: (o) => o.acceptedOn,
  },
  orderStatusColumn,
]

const submittedColumns: Column<Order>[] = [
  ...whose('Agreement #'),
  {
    id: 'submitted',
    label: 'Submitted',
    width: 128,
    render: (o) => formatDate(o.submittedOn),
    sortValue: (o) => o.submittedOn,
  },
  orderStatusColumn,
  {
    id: 'documents',
    label: 'Document Status',
    width: 160,
    render: (o) => <StatusChip label={o.documentStatus} />,
    sortValue: (o) => o.documentStatus,
  },
  {
    id: 'engineering',
    label: 'Engineering Status',
    width: 176,
    render: (o) => <StatusChip label={o.engineeringStatus} />,
    sortValue: (o) => o.engineeringStatus,
  },
]

const [numberColumn, nameColumn, repColumn, ...submittedDetails] = submittedColumns
/** Live has the rep before the name for a DRM. */
const drmSubmittedColumns = [
  numberColumn,
  repColumn,
  { ...nameColumn, defaultFrozen: false },
  ...submittedDetails,
  { ...officeColumns.dealer, defaultHidden: true },
]

type OrdersTab = 'pending' | 'submitted'

export interface OrdersViewProps {
  orders: Order[]
  /** For a DRM, who sees several dealers' orders and can act on those still to submit. */
  drm?: { office: Pick<OrderOffice, 'proposalHistory'>; proposalOffice: ProposalOffice }
}

/** Orders split into those still to submit and those already submitted. Each has live's own columns. */
export function OrdersView({ orders, drm }: OrdersViewProps) {
  const [tab, setTab] = useState<OrdersTab>('pending')
  const pending = orders.filter((o) => o.orderStatus === 'Pending Submission')
  const submitted = orders.filter((o) => o.orderStatus !== 'Pending Submission')
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Orders" count={orders.length} />
      <PageTabs
        label="Order status"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'pending', label: 'Pending Submission', count: pending.length },
          { value: 'submitted', label: 'Submitted', count: submitted.length },
        ]}
      />
      {tab === 'submitted' ? (
        <SubmittedOrders orders={submitted} forDrm={drm !== undefined} />
      ) : drm ? (
        <PendingOrders orders={pending} {...drm} forDrm />
      ) : (
        <DataTable
          key="pending"
          {...shared}
          tableId="orders"
          label="Orders pending submission"
          columns={pendingColumns}
          rows={pending}
          initialSort={{ columnId: 'accepted', direction: 'desc' }}
        />
      )}
    </Box>
  )
}

const shared = {
  getRowId: (o: Order) => o.proposalNumber,
  searchText: (o: Order) => `${o.name} ${o.proposalNumber} ${o.accountRep}`,
  searchPlaceholder: 'Search name or #',
  rowLines: 2,
} as const

interface SubmittedOrdersProps {
  orders: Order[]
  forDrm: boolean
}

/** With live's four filters: each status, and when the order was submitted. */
function SubmittedOrders({ orders, forDrm }: SubmittedOrdersProps) {
  const [range, setRange] = useState<DateRange>(emptyRange)
  const picks = useSelectFilters(
    orders,
    forDrm ? [...statusFilters, { label: 'Dealer', value: (o: Order) => o.dealer }] : statusFilters,
  )
  return (
    <DataTable
      {...shared}
      tableId={forDrm ? 'drm-orders-submitted' : 'orders-submitted'}
      label="Submitted orders"
      columns={forDrm ? drmSubmittedColumns : submittedColumns}
      rows={picks.rows.filter((o) => inRange(o.submittedOn, range))}
      allRows={orders}
      shortSearch
      initialSort={{ columnId: 'submitted', direction: 'desc' }}
      filters={
        <>
          {picks.filters}
          <DateRangeFilter label="Submitted" value={range} onChange={setRange} />
        </>
      }
      filtersActive={picks.active || range.from !== '' || range.to !== ''}
      onClearFilters={() => {
        picks.clear()
        setRange(emptyRange)
      }}
    />
  )
}
