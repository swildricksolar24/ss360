import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Order } from '../../api/types'
import { DataTable, PageHeader, PageTabs, StatusChip, TableLink, type Column } from '../../components/data'
import { formatDate } from '../../lib/format'

const columns: Column<Order>[] = [
  { id: 'rep', label: 'Account Rep', render: (o) => o.accountRep, sortValue: (o) => o.accountRep },
  {
    id: 'name',
    label: 'Name',
    render: (o) => <TableLink to={`/accounts/${o.accountNumber}/orders`}>{o.name}</TableLink>,
    sortValue: (o) => o.name,
  },
  { id: 'number', label: 'Proposal #', render: (o) => o.proposalNumber, sortValue: (o) => o.proposalNumber },
  {
    id: 'accepted',
    label: 'Accepted',
    render: (o) => formatDate(o.acceptedOn),
    sortValue: (o) => o.acceptedOn,
  },
  { id: 'agreement', label: 'Agreement', render: (o) => <StatusChip label={o.agreement} /> },
  { id: 'utility', label: 'Utility Packet', render: (o) => <StatusChip label={o.utilityPacket} /> },
  { id: 'status', label: 'Order Status', render: (o) => <StatusChip label={o.orderStatus} /> },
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
        label={tab === 'pending' ? 'Orders pending submission' : 'Submitted orders'}
        columns={columns}
        rows={tab === 'pending' ? pending : submitted}
        getRowId={(o) => o.proposalNumber}
        searchText={(o) => `${o.name} ${o.proposalNumber} ${o.accountRep}`}
        searchPlaceholder="Search name or #"
        initialSort={{ columnId: 'accepted', direction: 'desc' }}
      />
    </Box>
  )
}
