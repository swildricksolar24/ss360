import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Site, SiteType } from '../../api/types'
import {
  DataTable,
  PageHeader,
  SelectFilter,
  StatusChip,
  TableLink,
  type Column,
} from '../../components/data'
import { formatDate } from '../../lib/format'

const columns: Column<Site>[] = [
  {
    id: 'number',
    label: 'Site #',
    render: (s) => <TableLink to={`/accounts/${s.accountNumber}/details`}>{s.siteNumber}</TableLink>,
    sortValue: (s) => s.siteNumber,
  },
  { id: 'name', label: 'Name', render: (s) => s.name, sortValue: (s) => s.name },
  { id: 'address', label: 'Address', render: (s) => s.address },
  { id: 'status', label: 'Site Status', render: (s) => <StatusChip label={s.siteStatus} /> },
  { id: 'rep', label: 'Account Rep', render: (s) => s.accountRep, sortValue: (s) => s.accountRep },
  { id: 'type', label: 'Type', render: (s) => s.type, sortValue: (s) => s.type },
  {
    id: 'modified',
    label: 'Last Modified',
    render: (s) => formatDate(s.lastModified),
    sortValue: (s) => s.lastModified,
  },
]

type TypeFilter = 'all' | SiteType
const typeOptions = [
  { value: 'all', label: 'All' },
  { value: 'Residential', label: 'Residential' },
  { value: 'Commercial', label: 'Commercial' },
] as const

/** Every install site, across all accounts. */
export function SitesView({ sites }: { sites: Site[] }) {
  const [type, setType] = useState<TypeFilter>('all')
  const rows = sites.filter((s) => type === 'all' || s.type === type)
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Sites" count={sites.length} />
      <DataTable
        label="Sites"
        columns={columns}
        rows={rows}
        getRowId={(s) => s.siteNumber}
        searchText={(s) => `${s.siteNumber} ${s.name} ${s.address} ${s.accountRep}`}
        searchPlaceholder="Search name, address or #"
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        filters={<SelectFilter label="Type" value={type} options={typeOptions} onChange={setType} />}
        filtersActive={type !== 'all'}
        onClearFilters={() => setType('all')}
      />
    </Box>
  )
}
