import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { useState } from 'react'
import type { Account, AccountStatus } from '../../api/types'
import {
  DataTable,
  PageHeader,
  SelectFilter,
  StatusChip,
  TableLink,
  useNotYetBuilt,
  type Column,
} from '../../components/data'
import { formatDate } from '../../lib/format'

const columns: Column<Account>[] = [
  {
    id: 'number',
    label: 'Account #',
    render: (a) => <TableLink to={`/accounts/${a.accountNumber}/overview`}>{a.accountNumber}</TableLink>,
    sortValue: (a) => a.accountNumber,
  },
  { id: 'name', label: 'Name', render: (a) => a.name, sortValue: (a) => a.name },
  { id: 'phone', label: 'Phone', render: (a) => a.phone },
  { id: 'rep', label: 'Account Rep', render: (a) => a.accountRep, sortValue: (a) => a.accountRep },
  { id: 'source', label: 'Source', render: (a) => a.source, sortValue: (a) => a.source },
  { id: 'sites', label: 'Sites', render: (a) => a.siteCount, sortValue: (a) => a.siteCount, align: 'right' },
  {
    id: 'modified',
    label: 'Last Modified',
    render: (a) => formatDate(a.lastModified),
    sortValue: (a) => a.lastModified,
  },
  { id: 'status', label: 'Status', render: (a) => <StatusChip label={a.status} /> },
]

type StatusFilter = 'all' | AccountStatus
const statusOptions = [
  { value: 'all', label: 'All' },
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
] as const

/** Every account the dealer can see. */
export function AccountsView({ accounts }: { accounts: Account[] }) {
  const [status, setStatus] = useState<StatusFilter>('all')
  const { show, notice } = useNotYetBuilt()
  const rows = accounts.filter((a) => status === 'all' || a.status === status)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader
        title="Accounts"
        count={accounts.length}
        actions={
          <Button variant="contained" onClick={() => show('Add Account')}>
            Add Account
          </Button>
        }
      />
      <DataTable
        label="Accounts"
        columns={columns}
        rows={rows}
        getRowId={(a) => a.accountNumber}
        searchText={(a) => `${a.accountNumber} ${a.name} ${a.phone} ${a.accountRep}`}
        searchPlaceholder="Search name, phone or #"
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        filters={<SelectFilter label="Status" value={status} options={statusOptions} onChange={setStatus} />}
        filtersActive={status !== 'all'}
        onClearFilters={() => setStatus('all')}
      />
      {notice}
    </Box>
  )
}
