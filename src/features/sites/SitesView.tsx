import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import FlagOutlined from '@mui/icons-material/FlagOutlined'
import Box from '@mui/material/Box'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Site, SiteType } from '../../api/types'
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
import { accountPath } from '../../lib/paths'
import type { SiteEditor } from './useSiteEditor'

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

/** Live's order for the office, with its short words for the type. */
const officeColumns: Column<Site>[] = (
  ['number', 'name', 'address', 'status', 'rep', 'type', 'modified'] as const
).map((id) => {
  const column = columns.find((c) => c.id === id)!
  return id === 'type'
    ? { ...column, width: 80, render: (s) => (s.type === 'Commercial' ? 'COM' : 'RES') }
    : column
})

export interface SitesViewProps {
  sites: Site[]
  editor: SiteEditor
  /** Live's columns for the office, and a menu on each row. */
  forOffice?: boolean
  /** The ticked sites, by number. */
  selected: ReadonlySet<string>
  onSelectedChange: (selected: ReadonlySet<string>) => void
}

/** Every install site, across all accounts. */
export function SitesView({ sites, editor, forOffice = false, selected, onSelectedChange }: SitesViewProps) {
  const navigate = useNavigate()
  const [type, setType] = useState<TypeFilter>('all')
  const rows = sites.filter((s) => type === 'all' || s.type === type)
  const ticked = sites.filter((s) => selected.has(s.siteNumber))
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Sites" count={sites.length} />
      <DataTable
        label="Sites"
        columns={forOffice ? officeColumns : columns}
        selected={selected}
        onSelectedChange={onSelectedChange}
        actions={[
          {
            label: 'Update Site Status',
            icon: <FlagOutlined fontSize="small" />,
            onSelect: () => editor.updateStatus(ticked),
            disabled: ticked.length === 0,
          },
          {
            label: 'Delete',
            icon: <DeleteIcon fontSize="small" />,
            onSelect: () => editor.remove(ticked),
            disabled: ticked.length === 0,
          },
        ]}
        actionsHint={ticked.length === 0 ? 'Check one or more sites first' : undefined}
        rowActions={
          forOffice
            ? {
                width: 56,
                render: (s) => (
                  <ActionsMenu
                    dots
                    label={`Actions for ${s.siteNumber}`}
                    actions={[
                      {
                        label: 'View',
                        onSelect: () => void navigate(accountPath(s.accountNumber, 'details', s.siteNumber)),
                      },
                      { label: 'Update Site Status', onSelect: () => editor.updateStatus([s]) },
                      { label: 'Delete', onSelect: () => editor.remove([s]) },
                    ]}
                  />
                ),
              }
            : undefined
        }
        rows={rows}
        allRows={sites}
        tableId={forOffice ? 'office-sites' : 'sites'}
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
