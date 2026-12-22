import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Order } from '../../api/types'
import { DataTable, PageHeader, PageTabs, StatusChip, TableLink, type Column } from '../../components/data'
import { formatDate } from '../../lib/format'
import { proposalPath } from '../../lib/paths'

/** Laid out like Accounts: number, name, details, then date and status. */
const columns: Column<Order>[] = [
  {
    id: 'number',
    label: 'Proposal #',
    width: 160,
    render: (o) => <TableLink to={proposalPath(o)}>{o.proposalNumber}</TableLink>,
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
  {
    id: 'status',
    label: 'Order Status',
    width: 170,
    render: (o) => <StatusChip label={o.orderStatus} />,
    sortValue: (o) => o.orderStatus,
  },
]

type OrdersTab = 'pending' | 'submitted'

/** Orders split into those still to submit and those already submitted. */
export function OrdersView({ orders }: { orders: Order[] }) {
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
      <DataTable
        key={tab}
        tableId="orders"
        label={tab === 'pending' ? 'Orders pending submission' : 'Submitted orders'}
        columns={columns}
        rows={tab === 'pending' ? pending : submitted}
        getRowId={(o) => o.proposalNumber}
        searchText={(o) => `${o.name} ${o.proposalNumber} ${o.accountRep}`}
        searchPlaceholder="Search name or #"
        rowLines={2}
        initialSort={{ columnId: 'accepted', direction: 'desc' }}
      />
    </Box>
  )
}
