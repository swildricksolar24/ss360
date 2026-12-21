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

const columns: Column<Proposal>[] = [
  {
    id: 'number',
    label: 'Proposal #',
    render: (p) => <TableLink to={`/accounts/${p.accountNumber}/proposals`}>{p.proposalNumber}</TableLink>,
    sortValue: (p) => p.proposalNumber,
  },
  { id: 'rep', label: 'Account Rep', render: (p) => p.accountRep, sortValue: (p) => p.accountRep },
  { id: 'type', label: 'Type', render: (p) => p.type, sortValue: (p) => p.type },
  { id: 'status', label: 'Status', render: (p) => <StatusChip label={p.status} /> },
  { id: 'proposalName', label: 'Proposal Name', render: (p) => p.proposalName },
  { id: 'design', label: 'Design Status', render: (p) => <StatusChip label={p.designStatus} /> },
  { id: 'agreement', label: 'Agreement', render: (p) => <StatusChip label={p.agreement} /> },
  { id: 'utility', label: 'Utility Packet', render: (p) => <StatusChip label={p.utilityPacket} /> },
  {
    id: 'order',
    label: 'Order Status',
    render: (p) => (p.orderStatus ? <StatusChip label={p.orderStatus} /> : '--'),
  },
  {
    id: 'modified',
    label: 'Last Modified',
    render: (p) => formatDate(p.lastModified),
    sortValue: (p) => p.lastModified,
  },
  { id: 'name', label: 'Name', render: (p) => p.name, sortValue: (p) => p.name },
]

type StatusFilter = 'all' | ProposalStatus
const statusOptions = [
  { value: 'all', label: 'All' },
  ...(['Created', 'Sent', 'Accepted', 'Canceled'] as const).map((s) => ({ value: s, label: s })),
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
        getRowId={(p) => p.proposalNumber}
        searchText={(p) => `${p.proposalNumber} ${p.name} ${p.proposalName} ${p.accountRep}`}
        searchPlaceholder="Search name or #"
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
