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
  type DateRange,
} from '../../components/data'
import { proposalColumns } from './proposalColumns'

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
      <PageHeader title="Proposals" />
      <DataTable
        wideSearch
        rowOpensLink
        selectAll
        label="Proposals"
        columns={proposalColumns}
        rows={rows}
        allRows={proposals}
        tableId="proposals"
        getRowId={(p) => p.proposalNumber}
        searchText={(p) => `${p.proposalNumber} ${p.name} ${p.proposalName} ${p.accountRep}`}
        searchPlaceholder="Name or #"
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
