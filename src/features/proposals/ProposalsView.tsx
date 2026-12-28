import HideIcon from '@mui/icons-material/VisibilityOffOutlined'
import ShowIcon from '@mui/icons-material/VisibilityOutlined'
import Box from '@mui/material/Box'
import { useState } from 'react'
import type { ProposalStatus } from '../../api/types'
import {
  DataTable,
  DateRangeFilter,
  emptyRange,
  inRange,
  PageHeader,
  RowButton,
  SelectFilter,
  type DateRange,
} from '../../components/data'
import { proposalColumns } from './proposalColumns'
import { canHide, hideActions, type ProposalListProps } from './useHideProposal'

type StatusFilter = 'all' | ProposalStatus | 'Hidden'
const statusOptions = [
  { value: 'all', label: 'All' },
  ...(['Draft', 'Created', 'Sent', 'Accepted', 'Canceled', 'Hidden'] as const).map((s) => ({
    value: s,
    label: s,
  })),
] as const

/** Every proposal, with a status filter and a last-modified date range. Hidden ones have their own filter. */
export function ProposalsView(props: ProposalListProps) {
  const { proposals, onHide, selected, onSelectedChange } = props
  const [status, setStatus] = useState<StatusFilter>('all')
  const [range, setRange] = useState<DateRange>(emptyRange)
  const rows = proposals.filter(
    (p) =>
      (status === 'Hidden' ? p.hidden : !p.hidden && (status === 'all' || p.status === status)) &&
      inRange(p.lastModified, range),
  )
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Proposals" count={proposals.filter((p) => !p.hidden).length} />
      <DataTable
        label="Proposals"
        columns={proposalColumns}
        rows={rows}
        allRows={proposals}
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
