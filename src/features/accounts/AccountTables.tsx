import PushPin from '@mui/icons-material/PushPin'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { useState, type ReactElement, type ReactNode } from 'react'
import type {
  AccountDetail,
  AccountFile,
  AccountNote,
  ActivityEntry,
  Contact,
  Order,
  Proposal,
  Referral,
  Site,
} from '../../api/types'
import {
  DataTable,
  SectionTitle,
  SelectFilter,
  StatusChip,
  TableLink,
  type Column,
} from '../../components/data'
import { formatDate, formatDateTime, formatNumber } from '../../lib/format'
import { accountPath, orderLinkPath, proposalPath } from '../../lib/paths'
import type { AccountAddition } from './AccountAddDialog'
import { accountCard } from './accountCard'
import { siteNeedsYou } from './accountSites'
import type { AccountTab } from './accountTabs'

export interface AccountTableProps {
  /** The account with only the picked site's proposals and orders. */
  detail: AccountDetail
  /** The picked site's address, for accounts with several sites. */
  siteLabel?: string
  /** Opens the form behind a tab's "Add" button. */
  onAdd: (what: AccountAddition) => void
  canAddReferral?: boolean
  /** Opens the Add Site form, on the list of sites. Left out for someone who can't add sites. */
  onAddSite?: () => void
}

/** One card: a tab's heading, what it covers, the button that adds to it and the table. */
function TableTab({ title, covers, add, children }: TableTabProps) {
  return (
    <Box
      sx={{
        ...accountCard,
        minWidth: 0,
        overflow: 'hidden',
        '& > .MuiCard-root': { border: 0, borderRadius: 0 },
      }}
    >
      <Box
        sx={{
          px: 2,
          pt: 2,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <SectionTitle title={title} aside={covers} />
        {add && (
          <Button variant="outlined" onClick={add.onClick}>
            {add.label}
          </Button>
        )}
      </Box>
      {children}
    </Box>
  )
}

interface TableTabProps {
  title: string
  /** The site's address or "All sites", when the account has several. */
  covers?: string
  add?: { label: string; onClick: () => void }
  children: ReactNode
}

const allSites = (siteLabel?: string) => (siteLabel ? 'All sites' : undefined)

/** Says why a table is empty, unless it's only the search that found nothing. */
const whenEmpty = (rows: readonly unknown[], text: string) => (rows.length ? undefined : text)

const proposalColumns: Column<Proposal>[] = [
  {
    id: 'number',
    label: 'Proposal #',
    width: 160,
    render: (p) => <TableLink to={proposalPath(p)}>{p.proposalNumber}</TableLink>,
    sortValue: (p) => p.proposalNumber,
    defaultFrozen: true,
  },
  { id: 'type', label: 'Type', width: 92, render: (p) => p.type, sortValue: (p) => p.type },
  {
    id: 'kw',
    label: 'kW (DC)',
    width: 104,
    align: 'center',
    render: (p) => formatNumber(p.kwDc),
    sortValue: (p) => p.kwDc,
  },
  { id: 'panel', label: 'Panel', width: 186, render: (p) => p.panel ?? '--', sortValue: (p) => p.panel },
  {
    id: 'panelQty',
    label: 'Panel Qty',
    width: 116,
    align: 'center',
    render: (p) => formatNumber(p.panelQty),
    sortValue: (p) => p.panelQty,
  },
  {
    id: 'battery',
    label: 'Battery',
    width: 150,
    render: (p) => p.battery ?? '--',
    sortValue: (p) => p.battery,
  },
  {
    id: 'batteryQty',
    label: 'Battery Qty',
    width: 126,
    align: 'center',
    render: (p) => formatNumber(p.batteryQty),
    sortValue: (p) => p.batteryQty,
  },
  {
    id: 'status',
    label: 'Status',
    width: 110,
    render: (p) => <StatusChip label={p.status} />,
    sortValue: (p) => p.status,
  },
  {
    id: 'design',
    label: 'Design Status',
    width: 142,
    render: (p) => <StatusChip label={p.designStatus} />,
    sortValue: (p) => p.designStatus,
  },
  {
    id: 'modified',
    label: 'Last Modified',
    width: 142,
    render: (p) => formatDate(p.lastModified),
    sortValue: (p) => p.lastModified,
  },
  {
    id: 'proposalName',
    label: 'Proposal Name',
    width: 146,
    render: (p) => p.proposalName,
    sortValue: (p) => p.proposalName,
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
]

/** Live also has Expired and Hidden, which proposals here don't have. */
type ProposalFilter = 'all' | 'active' | 'canceled'
const proposalFilters = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'canceled', label: 'Canceled' },
] as const

function ProposalsTab({ detail, siteLabel }: AccountTableProps) {
  const [filter, setFilter] = useState<ProposalFilter>('active')
  const { proposals } = detail
  return (
    <TableTab title="Proposals" covers={siteLabel}>
      <DataTable
        label="Proposals"
        tableId="account-proposals"
        columns={proposalColumns}
        rows={proposals.filter(
          (p) => filter === 'all' || (p.status === 'Canceled') === (filter === 'canceled'),
        )}
        allRows={proposals}
        getRowId={(p) => p.proposalNumber}
        searchText={(p) => `${p.proposalNumber} ${p.proposalName} ${p.panel ?? ''} ${p.battery ?? ''}`}
        shortSearch
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={
          whenEmpty(proposals, 'No proposals yet.') ??
          (filter === 'active' && proposals.every((p) => p.status === 'Canceled')
            ? 'No active proposals. Pick "All" to see the canceled ones.'
            : undefined)
        }
        filters={
          <SelectFilter label="Status" value={filter} options={proposalFilters} onChange={setFilter} />
        }
        filtersActive={filter !== 'active'}
        onClearFilters={() => setFilter('active')}
      />
    </TableTab>
  )
}

const orderColumns: Column<Order>[] = [
  {
    id: 'number',
    label: 'Proposal #',
    width: 160,
    render: (o) => <TableLink to={orderLinkPath(o, 'overview')}>{o.proposalNumber}</TableLink>,
    sortValue: (o) => o.proposalNumber,
    defaultFrozen: true,
  },
  { id: 'type', label: 'Type', width: 92, render: (o) => o.type, sortValue: (o) => o.type },
  {
    id: 'plan',
    label: 'Plan Name',
    width: 150,
    render: (o) => o.planName,
    sortValue: (o) => o.planName,
  },
  {
    id: 'submitted',
    label: 'Submitted On',
    width: 142,
    render: (o) => formatDate(o.submittedOn),
    sortValue: (o) => o.submittedOn,
  },
  {
    id: 'documents',
    label: 'Document Status',
    width: 160,
    render: (o) => <StatusChip label={o.documentStatus} />,
    sortValue: (o) => o.documentStatus,
  },
  {
    id: 'engineering',
    label: 'Engineering Status',
    width: 176,
    render: (o) => <StatusChip label={o.engineeringStatus} />,
    sortValue: (o) => o.engineeringStatus,
  },
  {
    id: 'status',
    label: 'Order Status',
    width: 170,
    render: (o) => <StatusChip label={o.orderStatus} />,
    sortValue: (o) => o.orderStatus,
  },
]

/** As on live. Active is everything that isn't canceled or on hold. */
type OrderFilter = 'all' | 'active' | 'canceled' | 'hold'
const orderFilters = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'canceled', label: 'Canceled' },
  { value: 'hold', label: 'Hold' },
] as const

const filterOf = ({ orderStatus }: Order): OrderFilter =>
  orderStatus === 'Canceled' ? 'canceled' : orderStatus === 'Hold' ? 'hold' : 'active'

function OrdersTab({ detail, siteLabel }: AccountTableProps) {
  const [filter, setFilter] = useState<OrderFilter>('active')
  const { orders } = detail
  return (
    <TableTab title="Orders" covers={siteLabel}>
      <DataTable
        label="Orders"
        tableId="account-orders"
        columns={orderColumns}
        rows={orders.filter((o) => filter === 'all' || filterOf(o) === filter)}
        allRows={orders}
        getRowId={(o) => o.proposalNumber}
        searchText={(o) => `${o.proposalNumber} ${o.planName} ${o.orderStatus}`}
        shortSearch
        rowLines={2}
        initialSort={{ columnId: 'submitted', direction: 'desc' }}
        emptyText={whenEmpty(
          orders,
          'No orders yet. An order starts when an accepted proposal is submitted.',
        )}
        filters={<SelectFilter label="Status" value={filter} options={orderFilters} onChange={setFilter} />}
        filtersActive={filter !== 'active'}
        onClearFilters={() => setFilter('active')}
      />
    </TableTab>
  )
}

const fileColumns: Column<AccountFile>[] = [
  {
    id: 'name',
    label: 'Name',
    width: 280,
    render: (f) => f.name,
    sortValue: (f) => f.name,
    defaultFrozen: true,
  },
  { id: 'date', label: 'Date', width: 142, render: (f) => formatDate(f.date), sortValue: (f) => f.date },
  { id: 'type', label: 'Type', width: 120, render: (f) => f.type, sortValue: (f) => f.type },
]

type FileFilter = 'all' | 'Utility' | 'Archive'
const fileFilters = [
  { value: 'all', label: 'All' },
  { value: 'Utility', label: 'Utility' },
  { value: 'Archive', label: 'Archive' },
] as const

function FilesTab({ detail, siteLabel, onAdd }: AccountTableProps) {
  const [filter, setFilter] = useState<FileFilter>('all')
  const { files } = detail
  return (
    <TableTab
      title="Files"
      covers={allSites(siteLabel)}
      add={{ label: 'Add File', onClick: () => onAdd('file') }}
    >
      <DataTable
        label="Files"
        tableId="account-files"
        columns={fileColumns}
        rows={files.filter((f) => filter === 'all' || f.type === filter)}
        allRows={files}
        getRowId={(f) => f.id}
        rowLabel={(f) => f.name}
        searchText={(f) => f.name}
        shortSearch
        initialSort={{ columnId: 'date', direction: 'desc' }}
        emptyText={whenEmpty(files, 'No files yet.')}
        filters={<SelectFilter label="Type" value={filter} options={fileFilters} onChange={setFilter} />}
        filtersActive={filter !== 'all'}
        onClearFilters={() => setFilter('all')}
      />
    </TableTab>
  )
}

/** As tall as the text beside it. */
const pinSx = { fontSize: '1.15em', verticalAlign: 'text-bottom', mr: 0.5 }
const isPinned = (note: AccountNote) => note.pinned === true

const noteColumns = (accountNumber: string): Column<AccountNote>[] => [
  {
    id: 'type',
    label: 'Type',
    width: 122,
    render: (n) => <StatusChip label={n.type} />,
    sortValue: (n) => n.type,
  },
  {
    id: 'proposal',
    label: 'Proposal #',
    width: 160,
    render: (n) =>
      n.proposalNumber ? (
        <TableLink to={proposalPath({ accountNumber, proposalNumber: n.proposalNumber })}>
          {n.proposalNumber}
        </TableLink>
      ) : (
        '--'
      ),
    sortValue: (n) => n.proposalNumber,
  },
  {
    id: 'note',
    label: 'Note',
    width: 280,
    render: (n) =>
      n.pinned ? (
        <>
          <PushPin titleAccess="Pinned" color="secondary" sx={pinSx} />
          {n.note}
        </>
      ) : (
        n.note
      ),
    sortValue: (n) => n.note,
  },
  {
    id: 'createdBy',
    label: 'Created by',
    width: 126,
    render: (n) => n.createdBy,
    sortValue: (n) => n.createdBy,
  },
  {
    id: 'modified',
    label: 'Modified On',
    width: 200,
    render: (n) => formatDateTime(n.modifiedOn),
    sortValue: (n) => n.modifiedOn,
  },
]

function NotesTab({ detail, siteLabel, onAdd }: AccountTableProps) {
  const { notes, account } = detail
  return (
    <TableTab
      title="Notes"
      covers={allSites(siteLabel)}
      add={{ label: 'Add Note', onClick: () => onAdd('note') }}
    >
      <DataTable
        label="Notes"
        tableId="account-notes"
        columns={noteColumns(account.accountNumber)}
        rows={notes}
        pinned={isPinned}
        getRowId={(n) => n.id}
        rowLabel={(n) => `note from ${formatDateTime(n.modifiedOn)}`}
        searchText={(n) => `${n.note} ${n.proposalNumber ?? ''} ${n.createdBy} ${n.type}`}
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(notes, 'No notes yet.')}
      />
    </TableTab>
  )
}

const activityColumns: Column<ActivityEntry>[] = [
  {
    id: 'activity',
    label: 'Activity',
    width: 360,
    render: (a) => a.activity,
    sortValue: (a) => a.activity,
  },
  {
    id: 'modifiedBy',
    label: 'Modified By',
    width: 136,
    render: (a) => a.modifiedBy,
    sortValue: (a) => a.modifiedBy,
  },
  {
    id: 'modified',
    label: 'Modified On',
    width: 200,
    render: (a) => formatDateTime(a.modifiedOn),
    sortValue: (a) => a.modifiedOn,
  },
]

function ActivityTab({ detail, siteLabel }: AccountTableProps) {
  const { activity } = detail
  return (
    <TableTab title="Activity Log" covers={allSites(siteLabel)}>
      <DataTable
        label="Activity Log"
        tableId="account-activity"
        columns={activityColumns}
        rows={activity}
        getRowId={(a) => a.id}
        rowLabel={(a) => a.activity}
        searchText={(a) => `${a.activity} ${a.modifiedBy}`}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(activity, 'No activity yet.')}
      />
    </TableTab>
  )
}

const contactColumns: Column<Contact>[] = [
  {
    id: 'name',
    label: 'Name',
    width: 160,
    render: (c) => c.name,
    sortValue: (c) => c.name,
    defaultFrozen: true,
  },
  { id: 'email', label: 'Email', width: 250, render: (c) => c.email, sortValue: (c) => c.email },
  { id: 'phone', label: 'Phone', width: 140, render: (c) => c.phone || '--' },
  {
    id: 'modified',
    label: 'Modified',
    width: 136,
    render: (c) => formatDate(c.modified),
    sortValue: (c) => c.modified,
  },
]

function ContactsTab({ detail, siteLabel, onAdd }: AccountTableProps) {
  const { contacts } = detail
  return (
    <TableTab
      title="Contacts"
      covers={allSites(siteLabel)}
      add={{ label: 'Add Contact', onClick: () => onAdd('contact') }}
    >
      <DataTable
        label="Contacts"
        tableId="account-contacts"
        columns={contactColumns}
        rows={contacts}
        getRowId={(c) => c.id}
        rowLabel={(c) => c.name}
        searchText={(c) => `${c.name} ${c.email} ${c.phone}`}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(contacts, 'No contacts yet.')}
      />
    </TableTab>
  )
}

const referralColumns: Column<Referral>[] = [
  {
    id: 'name',
    label: 'Name',
    width: 150,
    render: (r) => r.name,
    sortValue: (r) => r.name,
    defaultFrozen: true,
  },
  { id: 'phone', label: 'Phone', width: 140, render: (r) => r.phone || '--' },
  { id: 'email', label: 'Email', width: 240, render: (r) => r.email, sortValue: (r) => r.email },
  {
    id: 'relation',
    label: 'Relation',
    width: 110,
    render: (r) => r.relation ?? '--',
    sortValue: (r) => r.relation,
  },
  { id: 'type', label: 'Type', width: 122, render: (r) => r.type ?? '--', sortValue: (r) => r.type },
  {
    id: 'modified',
    label: 'Modified',
    width: 136,
    render: (r) => formatDate(r.modified),
    sortValue: (r) => r.modified,
  },
]

function ReferralsTab({ detail, siteLabel, onAdd, canAddReferral = true }: AccountTableProps) {
  const { referrals } = detail
  return (
    <TableTab
      title="Referrals"
      covers={allSites(siteLabel)}
      add={canAddReferral ? { label: 'Add Referral', onClick: () => onAdd('referral') } : undefined}
    >
      <DataTable
        label="Referrals"
        tableId="account-referrals"
        columns={referralColumns}
        rows={referrals}
        getRowId={(r) => r.id}
        rowLabel={(r) => r.name}
        searchText={(r) => `${r.name} ${r.email} ${r.phone}`}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(referrals, 'No referrals yet.')}
      />
    </TableTab>
  )
}

/** A site in the list, with what the list counts for it. */
interface SiteRow extends Site {
  proposalCount: number
  orderCount: number
  needsYou: boolean
}

const siteColumns: Column<SiteRow>[] = [
  {
    id: 'address',
    label: 'Address',
    width: 280,
    render: (s) => (
      <TableLink to={accountPath(s.accountNumber, 'details', s.siteNumber)}>{s.address}</TableLink>
    ),
    sortValue: (s) => s.address,
    defaultFrozen: true,
  },
  { id: 'number', label: 'Site #', width: 130, render: (s) => s.siteNumber, sortValue: (s) => s.siteNumber },
  {
    id: 'status',
    label: 'Site Status',
    width: 130,
    render: (s) => <StatusChip label={s.siteStatus} />,
    sortValue: (s) => s.siteStatus,
  },
  { id: 'type', label: 'Type', width: 120, render: (s) => s.type, sortValue: (s) => s.type },
  {
    id: 'proposals',
    label: 'Proposals',
    width: 112,
    align: 'center',
    render: (s) => formatNumber(s.proposalCount),
    sortValue: (s) => s.proposalCount,
  },
  {
    id: 'orders',
    label: 'Orders',
    width: 100,
    align: 'center',
    render: (s) => formatNumber(s.orderCount),
    sortValue: (s) => s.orderCount,
  },
  {
    id: 'needsYou',
    label: 'Needs You',
    width: 124,
    render: (s) => (s.needsYou ? <StatusChip label="Needs you" tone="warning" /> : '--'),
    sortValue: (s) => (s.needsYou ? 0 : 1),
  },
  {
    id: 'modified',
    label: 'Last Modified',
    width: 142,
    render: (s) => formatDate(s.lastModified),
    sortValue: (s) => s.lastModified,
  },
]

/** Every site on the account, each opening on its Details. */
function SitesTab({ detail, onAddSite }: AccountTableProps) {
  const rows: SiteRow[] = detail.sites.map((s) => ({
    ...s,
    proposalCount: detail.proposals.filter((p) => p.siteNumber === s.siteNumber).length,
    orderCount: detail.orders.filter((o) => o.siteNumber === s.siteNumber).length,
    needsYou: siteNeedsYou(detail, s.siteNumber),
  }))
  return (
    <TableTab title="Sites" add={onAddSite ? { label: 'Add Site', onClick: onAddSite } : undefined}>
      <DataTable
        label="Sites"
        tableId="account-sites"
        columns={siteColumns}
        rows={rows}
        getRowId={(s) => s.siteNumber}
        rowLabel={(s) => s.address}
        searchText={(s) => `${s.address} ${s.siteNumber} ${s.siteStatus}`}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(rows, 'No sites yet.')}
      />
    </TableTab>
  )
}

type TableTabId = Exclude<AccountTab, 'details' | 'chats'>

const tabs: Record<TableTabId, (props: AccountTableProps) => ReactElement> = {
  sites: SitesTab,
  proposals: ProposalsTab,
  orders: OrdersTab,
  files: FilesTab,
  notes: NotesTab,
  activity: ActivityTab,
  contacts: ContactsTab,
  referrals: ReferralsTab,
}

/** The table behind each tab except Details and Chats, with the live portal's columns in the live order. */
export function AccountTable({ tab, ...props }: AccountTableProps & { tab: TableTabId }) {
  const Tab = tabs[tab]
  return <Tab {...props} />
}
