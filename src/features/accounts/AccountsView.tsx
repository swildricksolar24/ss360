import BlockIcon from '@mui/icons-material/Block'
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutlined'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import Box from '@mui/material/Box'
import Snackbar from '@mui/material/Snackbar'
import { useState, type ReactNode } from 'react'
import type { AccountStatusChange, AccountTransfer } from '../../api/accounts'
import type { Account, AccountStatus } from '../../api/types'
import {
  DataTable,
  PageHeader,
  SelectFilter,
  StatusChip,
  TableLink,
  type Column,
} from '../../components/data'
import { formatDate } from '../../lib/format'
import { AccountStatusDialog } from './AccountStatusDialog'
import { countAccounts } from './countAccounts'
import { TransferDialog, type UserList } from './TransferDialog'

/** Every column the live portal offers, in its order. The hidden ones are in Manage Columns. */
const columns: Column<Account>[] = [
  {
    id: 'number',
    label: 'Account #',
    width: 115,
    render: (a) => <TableLink to={`/accounts/${a.accountNumber}/overview`}>{a.accountNumber}</TableLink>,
    sortValue: (a) => a.accountNumber,
    defaultFrozen: true,
  },
  {
    id: 'name',
    label: 'Name',
    width: 130,
    render: (a) => a.name,
    sortValue: (a) => a.name,
    defaultFrozen: true,
  },
  {
    id: 'email',
    label: 'Email',
    width: 298,
    render: (a) => a.email,
    sortValue: (a) => a.email,
    defaultHidden: true,
  },
  { id: 'phone', label: 'Phone', width: 145, render: (a) => a.phone || '--' },
  {
    id: 'rep',
    label: 'Account Rep',
    width: 120,
    render: (a) => a.accountRep,
    sortValue: (a) => a.accountRep,
  },
  {
    id: 'company',
    label: 'Company',
    width: 190,
    render: (a) => a.company ?? '--',
    sortValue: (a) => a.company,
    defaultHidden: true,
  },
  {
    id: 'title',
    label: 'Title',
    width: 162,
    render: (a) => a.title ?? '--',
    sortValue: (a) => a.title,
    defaultHidden: true,
  },
  { id: 'source', label: 'Source', width: 130, render: (a) => a.source, sortValue: (a) => a.source },
  {
    id: 'sites',
    label: 'Sites',
    width: 80,
    render: (a) => a.siteCount,
    sortValue: (a) => a.siteCount,
    align: 'center',
  },
  {
    id: 'proposals',
    label: 'Proposals',
    width: 112,
    render: (a) => a.proposalCount,
    sortValue: (a) => a.proposalCount,
    align: 'center',
    defaultHidden: true,
  },
  {
    id: 'orders',
    label: 'Orders',
    width: 96,
    render: (a) => a.orderCount,
    sortValue: (a) => a.orderCount,
    align: 'center',
    defaultHidden: true,
  },
  {
    id: 'role',
    label: 'Role',
    width: 168,
    render: (a) => a.role,
    sortValue: (a) => a.role,
    defaultHidden: true,
  },
  {
    id: 'referral',
    label: 'Referral Name',
    width: 144,
    render: (a) => a.referralName ?? '--',
    sortValue: (a) => a.referralName,
    defaultHidden: true,
  },
  {
    id: 'created',
    label: 'Created On',
    width: 136,
    render: (a) => formatDate(a.createdOn),
    sortValue: (a) => a.createdOn,
    defaultHidden: true,
  },
  {
    id: 'modified',
    label: 'Last Modified',
    width: 136,
    render: (a) => formatDate(a.lastModified),
    sortValue: (a) => a.lastModified,
  },
  {
    id: 'status',
    label: 'Status',
    width: 87,
    render: (a) => <StatusChip label={a.status} />,
    sortValue: (a) => a.status,
  },
]

type StatusFilter = 'all' | AccountStatus
const statusOptions = [
  { value: 'all', label: 'All' },
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
] as const

export interface AccountsViewProps {
  accounts: Account[]
  /** Who accounts can be transferred to. */
  users: UserList
  /** Buttons beside the title. */
  actions?: ReactNode
  onSetStatus: (change: AccountStatusChange) => Promise<void>
  onTransfer: (transfer: AccountTransfer) => Promise<void>
}

/** Every account the dealer can see, with actions for the checked ones. */
export function AccountsView({ accounts, users, actions, onSetStatus, onTransfer }: AccountsViewProps) {
  const [status, setStatus] = useState<StatusFilter>('all')
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  // The accounts are kept as they were when the window opened, so it doesn't change as it saves.
  const [asking, setAsking] = useState<{ to: AccountStatus | 'transfer'; accounts: Account[] } | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const rows = accounts.filter((a) => status === 'all' || a.status === status)
  // From every account, not just the ones showing, so checked rows hidden by a filter still count.
  const checked = accounts.filter((a) => selected.has(a.accountNumber))

  function finish(message: string) {
    setAsking(null)
    setSelected(new Set())
    setDone(message)
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Accounts" count={accounts.length} actions={actions} />
      <DataTable
        label="Accounts"
        columns={columns}
        rows={rows}
        allRows={accounts}
        tableId="accounts"
        selected={selected}
        onSelectedChange={setSelected}
        actions={[
          {
            label: 'Activate',
            icon: <CheckCircleIcon fontSize="small" />,
            onSelect: () => setAsking({ to: 'Active', accounts: checked }),
            disabled: !checked.some((a) => a.status === 'Inactive'),
          },
          {
            label: 'Deactivate',
            icon: <BlockIcon fontSize="small" />,
            onSelect: () => setAsking({ to: 'Inactive', accounts: checked }),
            disabled: !checked.some((a) => a.status === 'Active'),
          },
          {
            label: 'Transfer',
            icon: <SwapHorizIcon fontSize="small" />,
            onSelect: () => setAsking({ to: 'transfer', accounts: checked }),
            disabled: checked.length === 0,
          },
        ]}
        getRowId={(a) => a.accountNumber}
        searchText={(a) => `${a.accountNumber} ${a.name} ${a.phone} ${a.accountRep}`}
        searchPlaceholder="Search name, phone or #"
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        filters={<SelectFilter label="Status" value={status} options={statusOptions} onChange={setStatus} />}
        filtersActive={status !== 'all'}
        onClearFilters={() => setStatus('all')}
      />
      {asking && asking.to !== 'transfer' && (
        <AccountStatusDialog
          accounts={asking.accounts}
          status={asking.to}
          onClose={() => setAsking(null)}
          onConfirm={async (changing, status, notes) => {
            await onSetStatus({
              accountNumbers: changing.map((a) => a.accountNumber),
              status,
              ...(notes && { notes }),
            })
            finish(`${countAccounts(changing.length)} ${status === 'Active' ? 'activated' : 'deactivated'}`)
          }}
        />
      )}
      {asking?.to === 'transfer' && (
        <TransferDialog
          accounts={asking.accounts}
          users={users}
          onClose={() => setAsking(null)}
          onConfirm={async (moving, user) => {
            await onTransfer({ accountNumbers: moving.map((a) => a.accountNumber), userId: user.id })
            finish(`${countAccounts(moving.length)} transferred to ${user.name}`)
          }}
        />
      )}
      <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
    </Box>
  )
}
