import Box from '@mui/material/Box'
import { useNavigate } from 'react-router'
import type { Dealer } from '../../api/types'
import { ActionsMenu, DataTable, PageHeader, StatusChip, TableLink, type Column } from '../../components/data'
import { formatDate } from '../../lib/format'
import { dealerPath } from '../../lib/paths'
import type { DealerOffice } from './useDealerOffice'
import { useUserStatusFilter } from './useUserStatusFilter'

/** Whether they run the dealership. The rest of its team, on a DRM's list, has no details to open. */
const runsIt = ({ role }: Dealer) => role === 'Dealer' || role === 'Dealer Manager'

/** Live's columns, in its order. */
const columns: Column<Dealer>[] = [
  {
    id: 'number',
    label: 'Dealer ID',
    width: 92,
    render: (d) => (runsIt(d) ? <TableLink to={dealerPath(d.id)}>{d.dealerId}</TableLink> : d.dealerId),
    sortValue: (d) => d.dealerId,
    defaultFrozen: true,
  },
  { id: 'name', label: 'User Name', width: 100, render: (d) => d.name, sortValue: (d) => d.name },
  {
    id: 'company',
    label: 'Dealer Company',
    width: 139,
    render: (d) => d.company,
    sortValue: (d) => d.company,
  },
  { id: 'email', label: 'Email', width: 248, render: (d) => d.email },
  { id: 'phone', label: 'Phone', width: 144, render: (d) => d.phone },
  { id: 'role', label: 'Role', width: 108, render: (d) => d.role, sortValue: (d) => d.role },
  {
    id: 'modified',
    label: 'Modified',
    width: 128,
    render: (d) => formatDate(d.modified),
    sortValue: (d) => d.modified,
  },
  {
    id: 'status',
    label: 'Status',
    width: 90,
    render: (d) => <StatusChip label={d.status} />,
    sortValue: (d) => d.status,
  },
]

export interface DealersViewProps {
  dealers: Dealer[]
  office: DealerOffice
}

/** The office's Users page: everyone who runs a dealership. For a DRM, their dealers and the dealers' teams. */
export function DealersView({ dealers, office }: DealersViewProps) {
  const navigate = useNavigate()
  const byStatus = useUserStatusFilter(dealers)
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Users" count={dealers.length} />
      <DataTable
        label="Users"
        tableId="office-users"
        columns={columns}
        {...byStatus}
        getRowId={(d) => d.id}
        rowLabel={(d) => d.name}
        searchText={(d) => `${d.dealerId} ${d.name} ${d.company} ${d.email}`}
        searchPlaceholder="Search name, company or email"
        rowLines={2}
        initialSort={{ columnId: 'number', direction: 'asc' }}
        rowActions={{
          width: 56,
          render: (d) => (
            <ActionsMenu
              dots
              label={`Actions for ${d.name}`}
              actions={[
                {
                  label: 'View',
                  onSelect: () => void navigate(dealerPath(d.id)),
                  disabled: !runsIt(d),
                },
                {
                  label: d.status === 'Active' ? 'Deactivate' : 'Activate',
                  onSelect: () => office.setStatus(d),
                },
                {
                  label: 'Reset Password',
                  onSelect: () => office.resetPassword(d),
                  disabled: d.status !== 'Active',
                },
                {
                  label: 'Login as Dealer',
                  onSelect: () => office.loginAs(d),
                  disabled: d.status !== 'Active' || !runsIt(d),
                },
              ]}
            />
          ),
        }}
      />
    </Box>
  )
}
