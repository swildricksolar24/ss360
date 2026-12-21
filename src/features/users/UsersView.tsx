import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { useState } from 'react'
import type { AccountStatus, PortalUser } from '../../api/types'
import {
  DataTable,
  PageHeader,
  SelectFilter,
  StatusChip,
  useNotYetBuilt,
  type Column,
} from '../../components/data'
import { formatDate } from '../../lib/format'

const columns: Column<PortalUser>[] = [
  { id: 'name', label: 'Name', render: (u) => u.name, sortValue: (u) => u.name },
  { id: 'email', label: 'Email', render: (u) => u.email },
  { id: 'phone', label: 'Phone', render: (u) => u.phone },
  { id: 'role', label: 'Role', render: (u) => u.role, sortValue: (u) => u.role },
  { id: 'modified', label: 'Modified', render: (u) => formatDate(u.modified), sortValue: (u) => u.modified },
  { id: 'status', label: 'Status', render: (u) => <StatusChip label={u.status} /> },
]

const statusOptions = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
] as const

/** The dealer's team. Shows active users unless "Inactive" is picked, like the live portal. */
export function UsersView({ users }: { users: PortalUser[] }) {
  const [status, setStatus] = useState<AccountStatus>('Active')
  const { show, notice } = useNotYetBuilt()
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader
        title="Users"
        count={users.length}
        actions={
          <Button variant="contained" onClick={() => show('Add User')}>
            Add User
          </Button>
        }
      />
      <DataTable
        label="Users"
        columns={columns}
        rows={users.filter((u) => u.status === status)}
        getRowId={(u) => u.id}
        searchText={(u) => `${u.name} ${u.email} ${u.role}`}
        searchPlaceholder="Search name or email"
        initialSort={{ columnId: 'name', direction: 'asc' }}
        filters={<SelectFilter label="Status" value={status} options={statusOptions} onChange={setStatus} />}
        filtersActive={status !== 'Active'}
        onClearFilters={() => setStatus('Active')}
      />
      {notice}
    </Box>
  )
}
