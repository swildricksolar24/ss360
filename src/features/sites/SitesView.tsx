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
    label: 'Site Lead Status',
    width: 130,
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
  /** What the office can do from the list. Without it there is no row menu. */
  office?: { updateStatus: (site: Site) => void; remove: (site: Site) => void }
}

/** Every install site, across all accounts. */
export function SitesView({ sites, office }: SitesViewProps) {
  const navigate = useNavigate()
  return (
    <ListPage title="Sites">
      <DataTable
        tools="above"
        fillHeight
        filterGroups={filterGroups}
        rowOpensLink
        selectAll
        label="Sites"
        columns={office ? officeColumns : columns}
        rowActions={
          office && {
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
                  { label: 'Update Site Status', onSelect: () => office.updateStatus(s) },
                  { label: 'Delete', onSelect: () => office.remove(s) },
                ]}
              />
            ),
          }
        }
        rows={sites}
        tableId={office ? 'office-sites' : 'sites'}
        getRowId={(s) => s.siteNumber}
        searchText={(s) => `${s.siteNumber} ${s.name} ${s.address} ${s.accountRep}`}
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
      />
    </ListPage>
  )
}
