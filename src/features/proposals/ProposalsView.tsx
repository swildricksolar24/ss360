import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Proposal, ProposalStatus } from '../../api/types'
import {
  DataTable,
  DateRangeFilter,
  emptyRange,
  inRange,
  PageHeader,
  SelectFilter,
  StatusChip,
  TableLink,
  type Column,
  type DateRange,
} from '../../components/data'
import { formatDate } from '../../lib/format'
import { proposalPath } from '../../lib/paths'

/** Laid out like Accounts: number, name, details, then date and status. The rest is in Manage Columns. */
const columns: Column<Proposal>[] = [
  {
    id: 'number',
    label: 'Proposal #',
    width: 160,
    render: (p) => <TableLink to={proposalPath(p)}>{p.proposalNumber}</TableLink>,
    sortValue: (p) => p.proposalNumber,
    defaultFrozen: true,
  },
  {
    id: 'name',
    label: 'Name',
    width: 130,
    render: (p) => p.name,
    sortValue: (p) => p.name,
    defaultFrozen: true,
  },
  { id: 'proposalName', label: 'Proposal Name', width: 122, render: (p) => p.proposalName },
  {
    id: 'rep',
    label: 'Account Rep',
    width: 120,
    render: (p) => p.accountRep,
    sortValue: (p) => p.accountRep,
  },
  {
    id: 'type',
    label: 'Type',
    width: 92,
    render: (p) => p.type,
    sortValue: (p) => p.type,
    defaultHidden: true,
  },
  {
    id: 'design',
    label: 'Design Status',
    width: 137,
    render: (p) => <StatusChip label={p.designStatus} />,
    sortValue: (p) => p.designStatus,
    defaultHidden: true,
  },
  {
    id: 'agreement',
    label: 'Agreement',
    width: 120,
    render: (p) => <StatusChip label={p.agreement} />,
    sortValue: (p) => p.agreement,
    defaultHidden: true,
  },
  {
    id: 'utility',
    label: 'Utility Packet',
    width: 133,
    render: (p) => <StatusChip label={p.utilityPacket} />,
    sortValue: (p) => p.utilityPacket,
    defaultHidden: true,
  },
  {
    id: 'order',
    label: 'Order Status',
    width: 170,
    render: (p) => (p.orderStatus ? <StatusChip label={p.orderStatus} /> : '--'),
    sortValue: (p) => p.orderStatus,
  },
  {
    id: 'modified',
    label: 'Last Modified',
    width: 136,
    render: (p) => formatDate(p.lastModified),
    sortValue: (p) => p.lastModified,
  },
  {
    id: 'status',
    label: 'Status',
    width: 104,
    render: (p) => <StatusChip label={p.status} />,
    sortValue: (p) => p.status,
  },
]

type StatusFilter = 'all' | ProposalStatus
const statusOptions = [
  { value: 'all', label: 'All' },
  ...(['Draft', 'Created', 'Sent', 'Accepted', 'Canceled'] as const).map((s) => ({ value: s, label: s })),
] as const

/** Every proposal, with a status filter and a last-modified date range. */
export function ProposalsView({ proposals }: { proposals: Proposal[] }) {
  const [status, setStatus] = useState<StatusFilter>('all')
  const [range, setRange] = useState<DateRange>(emptyRange)
  const rows = proposals.filter(
    (p) => (status === 'all' || p.status === status) && inRange(p.lastModified, range),
  )
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Proposals" count={proposals.length} />
      <DataTable
        label="Proposals"
        columns={columns}
        rows={rows}
        allRows={proposals}
        tableId="proposals"
        getRowId={(p) => p.proposalNumber}
        searchText={(p) => `${p.proposalNumber} ${p.name} ${p.proposalName} ${p.accountRep}`}
        searchPlaceholder="Name or #"
        shortSearch
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        filters={
          <>
            <SelectFilter label="Status" value={status} options={statusOptions} onChange={setStatus} />
            <DateRangeFilter label="Modified" value={range} onChange={setRange} />
          </>
        }
        filtersActive={status !== 'all' || range.from !== '' || range.to !== ''}
        onClearFilters={() => {
          setStatus('all')
          setRange(emptyRange)
        }}
      />
    </Box>
  )
}
