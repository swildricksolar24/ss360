import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import FlagOutlined from '@mui/icons-material/FlagOutlined'
import { useNavigate } from 'react-router'
import type { Site } from '../../api/types'
import {
  ActionsMenu,
  DataTable,
  ListPage,
  dateChoices,
  StatusChip,
  TableLink,
  type Column,
  type TableFilter,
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
    width: 118,
    render: (s) => s.name,
    sortValue: (s) => s.name,
    defaultFrozen: true,
  },
  {
    id: 'address',
    label: 'Address',
    width: 201,
    exportValue: (s) => s.address,
    render: (s) => <Address value={s.address} />,
  },
  {
    id: 'rep',
    label: 'Account Rep',
    width: 106,
    render: (s) => s.accountRep,
    sortValue: (s) => s.accountRep,
  },
  { id: 'type', label: 'Type', width: 107, render: (s) => s.type, sortValue: (s) => s.type },
  {
    id: 'modified',
    label: 'Last Modified',
    width: 128,
    render: (s) => formatDate(s.lastModified),
    sortValue: (s) => s.lastModified,
  },
  {
    id: 'status',
    label: 'Site Lead Status',
    width: 140,
    render: (s) => <StatusChip label={s.siteStatus} />,
    sortValue: (s) => s.siteStatus,
  },
]

/** The Filter box's groups, as in House Cue. */
const filterGroups: TableFilter<Site>[] = [
  { id: 'status', label: 'Site Lead Status', value: (s) => s.siteStatus },
  { id: 'type', label: 'Type', value: (s) => s.type },
  { id: 'rep', label: 'Account Rep', value: (s) => s.accountRep },
  { id: 'modified', label: 'Last Modified', choices: dateChoices((s) => s.lastModified) },
]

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
  const ticked = sites.filter((s) => selected.has(s.siteNumber))
  return (
    <ListPage title="Sites">
      <DataTable
        tools="above"
        fillHeight
        filterGroups={filterGroups}
        rowOpensLink
        selectAll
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
        rows={sites}
        tableId={forOffice ? 'office-sites' : 'sites'}
        getRowId={(s) => s.siteNumber}
        searchText={(s) => `${s.siteNumber} ${s.name} ${s.address} ${s.accountRep}`}
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
      />
    </ListPage>
  )
}
