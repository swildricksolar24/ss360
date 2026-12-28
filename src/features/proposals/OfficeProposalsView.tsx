import Box from '@mui/material/Box'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Proposal } from '../../api/types'
import {
  ActionsMenu,
  DataTable,
  DateRangeFilter,
  emptyRange,
  inRange,
  PageHeader,
  SelectFilter,
  useNotYetBuilt,
  useSelectFilters,
  type Column,
  type DateRange,
} from '../../components/data'
import { proposalPath } from '../../lib/paths'
import type { OrderOffice } from '../orders/useOrderOffice'
import { proposalColumns } from './proposalColumns'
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

const accountOptions = [
  { value: 'active', label: 'Active Accounts' },
  { value: 'inactive', label: 'Inactive Accounts' },
  { value: 'all', label: 'All Accounts' },
] as const
type AccountsShown = (typeof accountOptions)[number]['value']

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
  const [accounts, setAccounts] = useState<AccountsShown>('active')
  const [range, setRange] = useState<DateRange>(emptyRange)
  const picks = useSelectFilters(proposals, [
    { label: 'Status', value: (p) => (p.hidden ? 'Hidden' : p.status), always: 'Hidden' },
  ])
  const rows = picks.rows.filter(
    (p) =>
      (!p.hidden || picks.picked('Status') === 'Hidden') &&
      inRange(p.lastModified, range) &&
      (accounts === 'all' || inactiveAccounts.has(p.accountNumber) === (accounts === 'inactive')),
  )
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Proposals" count={proposals.filter((p) => !p.hidden).length} />
      <DataTable
        label="Proposals"
        columns={columns}
        rows={rows}
        allRows={proposals}
        selected={selected}
        onSelectedChange={onSelectedChange}
        tableId="office-proposals"
        getRowId={(p) => p.proposalNumber}
        searchText={(p) => `${p.proposalNumber} ${p.name} ${p.proposalName} ${p.accountRep}`}
        searchPlaceholder="Name or #"
        shortSearch
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        filters={
          <>
            {picks.filters}
            <SelectFilter label="Accounts" value={accounts} options={accountOptions} onChange={setAccounts} />
            <DateRangeFilter label="Modified" value={range} onChange={setRange} />
          </>
        }
        filtersActive={picks.active || accounts !== 'active' || range.from !== '' || range.to !== ''}
        onClearFilters={() => {
          picks.clear()
          setAccounts('active')
          setRange(emptyRange)
        }}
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
    </Box>
  )
}
