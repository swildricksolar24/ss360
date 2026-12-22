import { useState } from 'react'
import type { AccountStatus, PortalUser } from '../../api/types'
import {
  DataTable,
  SelectFilter,
  StatusChip,
  TableButton,
  TableLink,
  type Column,
} from '../../components/data'
import { formatDate } from '../../lib/format'
import { useSignedInUser } from '../auth/signedInUser'

/**
 * Laid out like Accounts, with the name first. As on live, it opens the user, and nobody can edit
 * their own row: your own name goes to your settings instead.
 */
const columnsFor = (ownEmail: string, onEdit: (id: string) => void): Column<PortalUser>[] => [
  {
    id: 'name',
    label: 'Name',
    width: 136,
    render: (u) =>
      u.email.toLowerCase() === ownEmail.toLowerCase() ? (
        <TableLink to="/settings/dealer">{u.name}</TableLink>
      ) : (
        <TableButton onClick={() => onEdit(u.id)}>{u.name}</TableButton>
      ),
    sortValue: (u) => u.name,
    defaultFrozen: true,
  },
  { id: 'email', label: 'Email', width: 249, render: (u) => u.email },
  { id: 'phone', label: 'Phone', width: 145, render: (u) => u.phone },
  { id: 'role', label: 'Role', width: 120, render: (u) => u.role, sortValue: (u) => u.role },
  {
    id: 'modified',
    label: 'Modified',
    width: 129,
    render: (u) => formatDate(u.modified),
    sortValue: (u) => u.modified,
  },
  {
    id: 'status',
    label: 'Status',
    width: 87,
    render: (u) => <StatusChip label={u.status} />,
    sortValue: (u) => u.status,
  },
]

const statusOptions = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
] as const

export interface UsersTableProps {
  users: PortalUser[]
  /** Opens a user, by id. */
  onEdit: (id: string) => void
}

/** The dealer's team, on Users and on Settings → Users. Shows active users unless "Inactive" is picked, like the live portal. Someone locked is still active. */
export function UsersTable({ users, onEdit }: UsersTableProps) {
  const [status, setStatus] = useState<AccountStatus>('Active')
  const { email } = useSignedInUser()
  return (
    <DataTable
      label="Users"
      columns={columnsFor(email, onEdit)}
      rows={users.filter((u) => (u.status === 'Inactive') === (status === 'Inactive'))}
      allRows={users}
      tableId="users"
      getRowId={(u) => u.id}
      rowLabel={(u) => u.name}
      searchText={(u) => `${u.name} ${u.email} ${u.role}`}
      searchPlaceholder="Search name or email"
      shortSearch
      rowLines={2}
      initialSort={{ columnId: 'name', direction: 'asc' }}
      filters={<SelectFilter label="Status" value={status} options={statusOptions} onChange={setStatus} />}
      filtersActive={status !== 'Active'}
      onClearFilters={() => setStatus('Active')}
    />
  )
}
