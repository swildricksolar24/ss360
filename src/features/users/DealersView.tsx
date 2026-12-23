import Box from '@mui/material/Box'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { AccountStatus, Dealer } from '../../api/types'
import {
  ActionsMenu,
  DataTable,
  PageHeader,
  SelectFilter,
  StatusChip,
  TableLink,
  type Column,
} from '../../components/data'
import { formatDate } from '../../lib/format'
import { dealerPath } from '../../lib/paths'
import type { DealerOffice } from './useDealerOffice'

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
  { id: 'name', label: 'User Name', width: 112, render: (d) => d.name, sortValue: (d) => d.name },
  {
    id: 'company',
    label: 'Dealer Company',
    width: 144,
    render: (d) => d.company,
    sortValue: (d) => d.company,
  },
  { id: 'email', label: 'Email', width: 240, render: (d) => d.email },
  { id: 'phone', label: 'Phone', width: 140, render: (d) => d.phone },
  { id: 'role', label: 'Role', width: 94, render: (d) => d.role, sortValue: (d) => d.role },
  {
    id: 'modified',
    label: 'Modified',
    width: 130,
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

const statusOptions = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
] as const

export interface DealersViewProps {
  dealers: Dealer[]
  office: DealerOffice
}

/** The office's Users page: everyone who runs a dealership. For a DRM, their dealers and the dealers' teams. */
export function DealersView({ dealers, office }: DealersViewProps) {
  const navigate = useNavigate()
  const [status, setStatus] = useState<AccountStatus>('Active')
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Users" count={dealers.length} />
      <DataTable
        label="Users"
        tableId="office-users"
        columns={columns}
        rows={dealers.filter((d) => (d.status === 'Inactive') === (status === 'Inactive'))}
        allRows={dealers}
        getRowId={(d) => d.id}
        rowLabel={(d) => d.name}
        searchText={(d) => `${d.dealerId} ${d.name} ${d.company} ${d.email}`}
        searchPlaceholder="Search name, company or email"
        rowLines={2}
        initialSort={{ columnId: 'number', direction: 'asc' }}
        filters={<SelectFilter label="Status" value={status} options={statusOptions} onChange={setStatus} />}
        filtersActive={status !== 'Active'}
        onClearFilters={() => setStatus('Active')}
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
                  label: d.status === 'Inactive' ? 'Activate' : 'Deactivate',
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
