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
import { accountPath } from '../../lib/paths'

/** The street on one line, then the city, state and ZIP. */
function Address({ value }: { value: string }) {
  const [street, ...rest] = value.split(', ')
  return (
    <>
      {street}
      {rest.length > 0 && (
        <>
          <br />
          {rest.join(', ')}
        </>
      )}
    </>
  )
}

/** Laid out like Accounts: number, name, details, then date and status. */
const columns: Column<Site>[] = [
  {
    id: 'number',
    label: 'Site #',
    width: 129,
    render: (s) => (
      <TableLink to={accountPath(s.accountNumber, 'details', s.siteNumber)}>{s.siteNumber}</TableLink>
    ),
    sortValue: (s) => s.siteNumber,
    defaultFrozen: true,
  },
  {
    id: 'name',
    label: 'Name',
    width: 126,
    render: (s) => s.name,
    sortValue: (s) => s.name,
    defaultFrozen: true,
  },
  {
    id: 'address',
    label: 'Address',
    width: 205,
    exportValue: (s) => s.address,
    render: (s) => <Address value={s.address} />,
  },
  {
    id: 'rep',
    label: 'Account Rep',
    width: 112,
    render: (s) => s.accountRep,
    sortValue: (s) => s.accountRep,
  },
  { id: 'type', label: 'Type', width: 115, render: (s) => s.type, sortValue: (s) => s.type },
  {
    id: 'modified',
    label: 'Last Modified',
    width: 128,
    render: (s) => formatDate(s.lastModified),
    sortValue: (s) => s.lastModified,
  },
  {
    id: 'status',
    label: 'Site Status',
    width: 130,
    render: (s) => <StatusChip label={s.siteStatus} />,
    sortValue: (s) => s.siteStatus,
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
        allRows={sites}
        tableId="sites"
        getRowId={(s) => s.siteNumber}
        searchText={(s) => `${s.siteNumber} ${s.name} ${s.address} ${s.accountRep}`}
        searchPlaceholder="Search name, address or #"
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        filters={<SelectFilter label="Type" value={type} options={typeOptions} onChange={setType} />}
        filtersActive={type !== 'all'}
        onClearFilters={() => setType('all')}
      />
    </Box>
  )
}
