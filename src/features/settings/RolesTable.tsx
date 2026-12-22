import type { PortalRole } from '../../api/types'
import { DataTable, StatusChip, type Column } from '../../components/data'
import { formatDate } from '../../lib/format'

const columns: Column<PortalRole>[] = [
  { id: 'name', label: 'Role Name', width: 240, render: (r) => r.name, sortValue: (r) => r.name },
  {
    id: 'modified',
    label: 'Modified',
    width: 140,
    render: (r) => formatDate(r.modified),
    sortValue: (r) => r.modified,
  },
  {
    id: 'status',
    label: 'Status',
    width: 100,
    render: (r) => <StatusChip label={r.status} />,
    sortValue: (r) => r.status,
  },
]

/** Settings → Roles: what each kind of user can see and do. */
export function RolesTable({ roles }: { roles: PortalRole[] }) {
  return (
    <DataTable
      label="Roles"
      columns={columns}
      rows={roles}
      tableId="roles"
      getRowId={(r) => r.id}
      rowLabel={(r) => r.name}
      searchText={(r) => r.name}
      searchPlaceholder="Search roles"
      initialSort={{ columnId: 'name', direction: 'asc' }}
    />
  )
}
