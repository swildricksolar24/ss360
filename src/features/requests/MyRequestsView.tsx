import type { MyRequest } from '../../api/types'
import {
  DataTable,
  dateChoices,
  ListPage,
  StatusChip,
  TableLink,
  type Column,
  type TableFilter,
} from '../../components/data'
import { formatDate } from '../../lib/format'
import { requestPath } from '../../lib/paths'

const columns: Column<MyRequest>[] = [
  {
    id: 'number',
    label: 'Request #',
    width: 180,
    render: (r) => <TableLink to={requestPath(r.requestNumber)}>{r.requestNumber}</TableLink>,
    sortValue: (r) => r.requestNumber,
    defaultFrozen: true,
  },
  { id: 'type', label: 'Request', width: 210, render: (r) => `Design · ${r.type}`, sortValue: (r) => r.type },
  { id: 'customer', label: 'Customer', width: 170, render: (r) => r.customer, sortValue: (r) => r.customer },
  { id: 'site', label: 'Site #', width: 130, render: (r) => r.siteNumber, sortValue: (r) => r.siteNumber },
  { id: 'address', label: 'Address', width: 300, render: (r) => r.address, sortValue: (r) => r.address },
  {
    id: 'submitted',
    label: 'Submitted',
    width: 130,
    render: (r) => formatDate(r.requestedOn),
    sortValue: (r) => r.requestedOn,
  },
  {
    id: 'completed',
    label: 'Completed',
    width: 130,
    render: (r) => (r.completedOn && r.status === 'Completed' ? formatDate(r.completedOn) : '--'),
    sortValue: (r) => (r.status === 'Completed' ? r.completedOn : null),
  },
  {
    id: 'status',
    label: 'Status',
    width: 130,
    render: (r) => <StatusChip label={r.status} />,
    sortValue: (r) => r.status,
  },
]

const filterGroups: TableFilter<MyRequest>[] = [
  { id: 'status', label: 'Status', value: (r) => r.status },
  { id: 'type', label: 'Request', value: (r) => r.type },
  {
    id: 'submitted',
    label: 'Submitted',
    choices: dateChoices((r) => r.requestedOn),
    customRange: (r) => r.requestedOn,
  },
]

/**
 * A dealer's own requests (design requests, for now) and where each stands. Every one shows; Filter
 * narrows them by status. A click opens the request in a panel from the side.
 */
export function MyRequestsView({ requests }: { requests: MyRequest[] }) {
  return (
    <ListPage title="Design Requests">
      <DataTable
        tools="above"
        fillHeight
        filterGroups={filterGroups}
        rowOpensLink
        label="Design Requests"
        columns={columns}
        rows={requests}
        tableId="my-requests"
        getRowId={(r) => r.requestNumber}
        searchText={(r) => `${r.requestNumber} ${r.customer} ${r.siteNumber} ${r.address} ${r.status}`}
        initialSort={{ columnId: 'submitted', direction: 'desc' }}
        emptyText="No requests yet. Send one from a site's Design Request button."
      />
    </ListPage>
  )
}
