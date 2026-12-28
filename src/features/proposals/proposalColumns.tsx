import type { Proposal } from '../../api/types'
import { dateChoices, StatusChip, TableLink, type Column, type TableFilter } from '../../components/data'
import { formatDate } from '../../lib/format'
import { proposalPath } from '../../lib/paths'

/** Laid out like Accounts: number, name, details, then date and status. The rest is in Manage Columns. */
export const proposalColumns: Column<Proposal>[] = [
  {
    id: 'number',
    label: 'Proposal #',
    width: 155,
    render: (p) => <TableLink to={proposalPath(p)}>{p.proposalNumber}</TableLink>,
    sortValue: (p) => p.proposalNumber,
    defaultFrozen: true,
  },
  {
    id: 'name',
    label: 'Name',
    width: 122,
    render: (p) => p.name,
    sortValue: (p) => p.name,
    defaultFrozen: true,
  },
  { id: 'proposalName', label: 'Proposal Name', width: 94, wrapLabel: true, render: (p) => p.proposalName },
  {
    id: 'rep',
    label: 'Account Rep',
    width: 105,
    render: (p) => p.accountRep,
    sortValue: (p) => p.accountRep,
  },
  {
    id: 'type',
    label: 'Type',
    width: 92,
    render: (p) => p.type,
    sortValue: (p) => p.type,
    defaultHidden: true,
  },
  {
    id: 'design',
    label: 'Design Status',
    width: 137,
    render: (p) => <StatusChip label={p.designStatus} />,
    sortValue: (p) => p.designStatus,
    defaultHidden: true,
  },
  {
    id: 'agreement',
    label: 'Agreement',
    width: 120,
    render: (p) => <StatusChip label={p.agreement} />,
    sortValue: (p) => p.agreement,
    defaultHidden: true,
  },
  {
    id: 'utility',
    label: 'Utility Packet',
    width: 133,
    render: (p) => <StatusChip label={p.utilityPacket} />,
    sortValue: (p) => p.utilityPacket,
    defaultHidden: true,
  },
  {
    id: 'order',
    label: 'Order Status',
    width: 168,
    render: (p) => (p.orderStatus ? <StatusChip label={p.orderStatus} /> : '--'),
    sortValue: (p) => p.orderStatus,
  },
  {
    id: 'modified',
    label: 'Last Modified',
    width: 134,
    render: (p) => formatDate(p.lastModified),
    sortValue: (p) => p.lastModified,
  },
  {
    id: 'status',
    label: 'Status',
    width: 105,
    render: (p) => <StatusChip label={p.status} />,
    sortValue: (p) => p.status,
  },
]

/** The Filter box's groups over a list of proposals, as in House Cue. */
export const proposalFilters: TableFilter<Proposal>[] = [
  {
    id: 'status',
    label: 'Status',
    value: (p) => (p.hidden ? 'Hidden' : p.status),
    heldBack: 'Hidden',
  },
  { id: 'order', label: 'Order Status', value: (p) => p.orderStatus, none: 'No order' },
  { id: 'rep', label: 'Account Rep', value: (p) => p.accountRep },
  {
    id: 'modified',
    label: 'Last Modified',
    choices: dateChoices((p) => p.lastModified),
    customRange: (p) => p.lastModified,
  },
]
