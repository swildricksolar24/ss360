import PushPin from '@mui/icons-material/PushPin'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useId, useState, type ReactElement, type ReactNode } from 'react'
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
  SiteDesignRequest,
} from '../../api/types'
import {
  DataTable,
  SectionTitle,
  StatusChip,
  TableButton,
  TableLink,
  dateChoices,
  type Column,
  type TableFilter,
} from '../../components/data'
import { formatDate, formatDateTime, formatNumber } from '../../lib/format'
import { accountPath, orderLinkPath, proposalPath } from '../../lib/paths'
import { OpenRequest } from '../requests/OpenRequest'
import type { AccountAddition } from './AccountAddDialog'
import { accountCardPadding } from './accountCard'
import { FileViewer, type FileViewerProps } from './FileViewer'
import { NoteViewer } from './NoteViewer'
import { ActivityPanel, type RecordActions } from './AccountRecordPanel'
import { ContactWindow, ReferralWindow } from './PersonWindows'
import { siteNeedsYou } from './accountSites'
import { belowHeader } from './stickyHeader'
import type { AccountTab } from './accountTabs'

export interface AccountTableProps {
  /** The account with only the picked site's proposals and orders. */
  detail: AccountDetail
  /** Set on accounts with several sites, where Contacts and Referrals say they cover all of them. */
  siteLabel?: string
  /** Opens the form behind a tab's "Add" button. */
  onAdd: (what: AccountAddition) => void
  /** Starts a proposal for the site on screen. */
  onAddProposal?: () => void
  /** Sends a design request for the site on screen. Left out for people who don't send them. */
  onDesignRequest?: () => void
  canAddReferral?: boolean
  /** Opens the Add Site form, on the list of sites. Left out for someone who can't add sites. */
  onAddSite?: () => void
  /** Changes and deletes records from their side panels. Left out, the panels only show them. */
  records?: RecordActions
  /** Every site on the account, for a file's For. Left out: the sites in `detail`. */
  sites?: readonly Site[]
}

/**
 * One part of the account page: the heading, then one card with the table's search, Filter, Sort, Actions
 * and Add button on a pale strip, and the rows under it.
 */
function TableTab({ title, covers, id, children }: TableTabProps) {
  const titleId = useId()
  return (
    <Box
      {...(id && { component: 'section', id, tabIndex: -1, 'aria-labelledby': titleId })}
      sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0, ...(id && anchorSx) }}
    >
      {/* In line with what's inside the cards, as the Details cards' headings are. */}
      <Box sx={{ px: accountCardPadding }}>
        <SectionTitle id={titleId} title={title} aside={covers} />
      </Box>
      {children}
    </Box>
  )
}

/** Clear of the card at the top of the page when a menu scrolls to it. */
const anchorSx = { scrollMarginTop: belowHeader, '&:focus': { outline: 'none' } } as const

interface TableTabProps {
  title: string
  /** "All sites", when the account has several. */
  covers?: string
  /** Makes it a section of the page, for a menu to go to. */
  id?: string
  children: ReactNode
}

/** The button at the end of a table's tools that adds to it: the main thing to do there. */
function AddButton({
  label,
  onClick,
  variant = 'contained',
}: {
  label: string
  onClick: () => void
  variant?: 'contained' | 'outlined'
}) {
  return (
    <Button variant={variant} onClick={onClick}>
      {label}
    </Button>
  )
}

/**
 * What the tables on the account page share: the tools on a strip in the card, rows of the
 * same height, the five latest with "Show all" under them, and a click anywhere on a row to open it.
 */
const shared = { tools: 'strip', preview: 5, rowLines: 2, rowOpensLink: true } as const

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

/** Live also has Expired and Hidden, which proposals here don't have. Opens on the active ones. */
const proposalFilters: TableFilter<Proposal>[] = [
  {
    id: 'status',
    label: 'Status',
    choices: [
      { label: 'All', test: () => true },
      { label: 'Active', test: (p) => p.status !== 'Canceled' },
      { label: 'Canceled', test: (p) => p.status === 'Canceled' },
    ],
    initial: 1,
  },
  { id: 'design', label: 'Design Status', value: (p) => p.designStatus },
  { id: 'modified', label: 'Last Modified', choices: dateChoices((p) => p.lastModified) },
]

function ProposalsTab({ detail, onAddProposal }: AccountTableProps) {
  const { proposals } = detail
  return (
    <TableTab title="Proposals">
      <DataTable
        {...shared}
        filterGroups={proposalFilters}
        toolbarEnd={
          // For the site on screen. An account with no site can't have a proposal yet.
          detail.sites[0] && onAddProposal && <AddButton label="Add Proposal" onClick={onAddProposal} />
        }
        label="Proposals"
        tableId="account-proposals"
        columns={proposalColumns}
        rows={proposals}
        getRowId={(p) => p.proposalNumber}
        searchText={(p) => `${p.proposalNumber} ${p.proposalName} ${p.panel ?? ''} ${p.battery ?? ''}`}
        shortSearch
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(proposals, 'No proposals yet.')}
      />
    </TableTab>
  )
}

const requestColumns = (
  accountNumber: string,
  open: (r: SiteDesignRequest) => void,
): Column<SiteDesignRequest>[] => [
  {
    id: 'number',
    label: 'Request #',
    width: 180,
    render: (r) => (
      <TableButton opensRow onClick={() => open(r)}>
        {r.requestNumber}
      </TableButton>
    ),
    sortValue: (r) => r.requestNumber,
    defaultFrozen: true,
  },
  { id: 'type', label: 'Type', width: 150, render: (r) => r.type, sortValue: (r) => r.type },
  {
    id: 'proposal',
    label: 'Proposal #',
    width: 160,
    render: (r) =>
      r.proposalNumber ? (
        <TableLink to={proposalPath({ accountNumber, proposalNumber: r.proposalNumber })}>
          {r.proposalNumber}
        </TableLink>
      ) : (
        '--'
      ),
    sortValue: (r) => r.proposalNumber,
  },
  {
    id: 'requested',
    label: 'Requested On',
    width: 140,
    render: (r) => formatDate(r.requestedOn),
    sortValue: (r) => r.requestedOn,
  },
  {
    id: 'designer',
    label: 'Designer',
    width: 135,
    render: (r) => r.designer ?? 'Unassigned',
    sortValue: (r) => r.designer,
  },
  {
    id: 'completed',
    label: 'Completed On',
    width: 140,
    // Also set when one is canceled.
    render: (r) => (r.completedOn && r.status === 'Completed' ? formatDate(r.completedOn) : '--'),
    sortValue: (r) => (r.status === 'Completed' ? r.completedOn : null),
  },
  {
    id: 'status',
    label: 'Status',
    width: 125,
    render: (r) => <StatusChip label={r.status} />,
    sortValue: (r) => r.status,
  },
]

const requestFilters: TableFilter<SiteDesignRequest>[] = [
  { id: 'status', label: 'Status', value: (r) => r.status },
  { id: 'type', label: 'Type', value: (r) => r.type },
  { id: 'requested', label: 'Requested On', choices: dateChoices((r) => r.requestedOn) },
]

function DesignRequestsTab({ detail, onDesignRequest }: AccountTableProps) {
  const { designRequests, account } = detail
  const [open, setOpen] = useState<string | null>(null)
  return (
    <TableTab title="Design Requests">
      <DataTable
        {...shared}
        filterGroups={requestFilters}
        toolbarEnd={
          detail.sites[0] &&
          onDesignRequest && <AddButton label="Add Design Request" onClick={onDesignRequest} />
        }
        label="Design Requests"
        tableId="account-design-requests"
        columns={requestColumns(account.accountNumber, (r) => setOpen(r.requestNumber))}
        rows={designRequests}
        getRowId={(r) => r.requestNumber}
        searchText={(r) =>
          `${r.requestNumber} ${r.type} ${r.proposalNumber ?? ''} ${r.designer ?? ''} ${r.status}`
        }
        initialSort={{ columnId: 'requested', direction: 'desc' }}
        emptyText={whenEmpty(designRequests, 'No design requests yet.')}
      />
      {open && <OpenRequest key={open} requestNumber={open} onClose={() => setOpen(null)} onAccount />}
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

/** As on live. Active is everything that isn't canceled or on hold. Opens on the active ones. */
const orderFilters: TableFilter<Order>[] = [
  {
    id: 'status',
    label: 'Status',
    choices: [
      { label: 'All', test: () => true },
      { label: 'Active', test: (o) => o.orderStatus !== 'Canceled' && o.orderStatus !== 'Hold' },
      { label: 'Canceled', test: (o) => o.orderStatus === 'Canceled' },
      { label: 'Hold', test: (o) => o.orderStatus === 'Hold' },
    ],
    initial: 1,
  },
  { id: 'submitted', label: 'Submitted On', choices: dateChoices((o) => o.submittedOn) },
]

function OrdersTab({ detail }: AccountTableProps) {
  const { orders } = detail
  return (
    <TableTab title="Orders">
      <DataTable
        {...shared}
        filterGroups={orderFilters}
        label="Orders"
        tableId="account-orders"
        columns={orderColumns}
        rows={orders}
        getRowId={(o) => o.proposalNumber}
        searchText={(o) => `${o.proposalNumber} ${o.planName} ${o.orderStatus}`}
        shortSearch
        initialSort={{ columnId: 'submitted', direction: 'desc' }}
        emptyText={whenEmpty(
          orders,
          'No orders yet. An order starts when an accepted proposal is submitted.',
        )}
      />
    </TableTab>
  )
}

const fileColumns = (open: (f: AccountFile) => void): Column<AccountFile>[] => [
  {
    id: 'name',
    label: 'Name',
    width: 280,
    render: (f) => (
      <TableButton opensRow onClick={() => open(f)}>
        {f.name}
      </TableButton>
    ),
    sortValue: (f) => f.name,
    defaultFrozen: true,
  },
  { id: 'date', label: 'Date', width: 142, render: (f) => formatDate(f.date), sortValue: (f) => f.date },
  { id: 'type', label: 'Type', width: 120, render: (f) => f.type, sortValue: (f) => f.type },
]

const fileFilters: TableFilter<AccountFile>[] = [
  { id: 'type', label: 'Type', value: (f) => f.type },
  { id: 'date', label: 'Date', choices: dateChoices((f) => f.date) },
]

const FilesTab = ({ detail, onAdd, records, sites }: AccountTableProps) => (
  <FilesTable
    files={detail.files}
    sites={sites ?? detail.sites}
    toolbarEnd={<AddButton label="Add File" onClick={() => onAdd('file')} />}
    onRename={records && ((id, name) => records.change('files', id, { name }))}
    onDelete={records && ((id) => records.remove('files', id))}
  />
)

export interface FilesTableProps extends Pick<
  FileViewerProps,
  'sites' | 'onRename' | 'onDelete' | 'onUnlink'
> {
  /** Makes it a section of the page, for a menu to go to. */
  id?: string
  files: readonly AccountFile[]
  /** The buttons that add files. */
  toolbarEnd: ReactNode
}

/** Files, and the window that shows one. Also on a site's proposals. */
export function FilesTable({ id, files, toolbarEnd, ...viewer }: FilesTableProps) {
  const [open, setOpen] = useState<string | null>(null)
  // The arrows in a file's window step through them newest first, as the table starts.
  const newestFirst = [...files].sort((x, y) => y.date.localeCompare(x.date))
  return (
    <TableTab title="Files" id={id}>
      <DataTable
        {...shared}
        filterGroups={fileFilters}
        toolbarEnd={toolbarEnd}
        label="Files"
        tableId="account-files"
        columns={fileColumns((f) => setOpen(f.id))}
        rows={[...files]}
        getRowId={(f) => f.id}
        rowLabel={(f) => f.name}
        searchText={(f) => f.name}
        shortSearch
        initialSort={{ columnId: 'date', direction: 'desc' }}
        emptyText={whenEmpty(files, 'No files yet.')}
      />
      <FileViewer {...viewer} files={newestFirst} openId={open} onOpen={setOpen} />
    </TableTab>
  )
}

/** As tall as the text beside it. */
const pinSx = { fontSize: '1.15em', verticalAlign: 'text-bottom', mr: 0.5 }
const isPinned = (note: AccountNote) => note.pinned === true

const noteColumns = (accountNumber: string, open: (n: AccountNote) => void): Column<AccountNote>[] => [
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
    render: (n) => (
      <>
        {n.pinned && <PushPin titleAccess="Pinned" color="secondary" sx={pinSx} />}
        <TableButton opensRow quiet onClick={() => open(n)}>
          {n.note}
        </TableButton>
      </>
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

const noteFilters: TableFilter<AccountNote>[] = [
  { id: 'type', label: 'Type', value: (n) => n.type },
  { id: 'createdBy', label: 'Created by', value: (n) => n.createdBy },
  { id: 'modified', label: 'Modified On', choices: dateChoices((n) => n.modifiedOn) },
]

const NotesTab = ({ detail, onAdd, records }: AccountTableProps) => (
  <NotesTable
    accountNumber={detail.account.accountNumber}
    notes={detail.notes}
    onAdd={() => onAdd('note')}
    records={records}
  />
)

export interface NotesTableProps {
  title?: string
  /** Makes it a section of the page, for a menu to go to. */
  id?: string
  accountNumber: string
  notes: readonly AccountNote[]
  onAdd: () => void
  /** Changes and deletes notes. Left out, their window only shows them. */
  records?: RecordActions
}

/** An account's notes, and the window that shows one. Also on its proposals. */
export function NotesTable({ title = 'Notes', id, accountNumber, notes, onAdd, records }: NotesTableProps) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <TableTab title={title} id={id}>
      <DataTable
        {...shared}
        filterGroups={noteFilters}
        toolbarEnd={<AddButton label="Add Note" onClick={onAdd} />}
        label={title}
        tableId="account-notes"
        columns={noteColumns(accountNumber, (n) => setOpen(n.id))}
        rows={[...notes]}
        pinned={isPinned}
        getRowId={(n) => n.id}
        rowLabel={(n) => `note from ${formatDateTime(n.modifiedOn)}`}
        searchText={(n) => `${n.note} ${n.proposalNumber ?? ''} ${n.createdBy} ${n.type}`}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(notes, 'No notes yet.')}
      />
      <NoteViewer
        // As the table starts: pinned first, then newest.
        notes={[...notes].sort(
          (x, y) => Number(isPinned(y)) - Number(isPinned(x)) || y.modifiedOn.localeCompare(x.modifiedOn),
        )}
        openId={open}
        onOpen={setOpen}
        accountNumber={accountNumber}
        actions={records}
      />
    </TableTab>
  )
}

const activityColumns = (open: (a: ActivityEntry) => void): Column<ActivityEntry>[] => [
  {
    id: 'activity',
    label: 'Activity',
    width: 360,
    render: (a) => (
      <TableButton opensRow quiet onClick={() => open(a)}>
        {a.activity}
      </TableButton>
    ),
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

const activityFilters: TableFilter<ActivityEntry>[] = [
  { id: 'modifiedBy', label: 'Modified By', value: (a) => a.modifiedBy },
  { id: 'modified', label: 'Modified On', choices: dateChoices((a) => a.modifiedOn) },
]

/** The site's activity, newest first, on the Activity Log page. Nothing in it can be picked or changed. */
export function ActivityLogTable({ activity }: { activity: ActivityEntry[] }) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <>
      <DataTable
        {...shared}
        preview={undefined}
        checkable={false}
        filterGroups={activityFilters}
        label="Activity Log"
        tableId="account-activity"
        columns={activityColumns((a) => setOpen(a.id))}
        rows={activity}
        getRowId={(a) => a.id}
        rowLabel={(a) => a.activity}
        searchText={(a) => `${a.activity} ${a.modifiedBy}`}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(activity, 'No activity yet.')}
      />
      <ActivityPanel record={activity.find((a) => a.id === open)} onClose={() => setOpen(null)} />
    </>
  )
}

const contactColumns = (open: (c: Contact) => void): Column<Contact>[] => [
  {
    id: 'name',
    label: 'Name',
    width: 160,
    render: (c) => (
      <TableButton opensRow onClick={() => open(c)}>
        {c.name}
      </TableButton>
    ),
    sortValue: (c) => c.name,
    defaultFrozen: true,
  },
  { id: 'email', label: 'Email', width: 250, render: (c) => c.email, sortValue: (c) => c.email },
  {
    id: 'title',
    label: 'Title',
    width: 140,
    render: (c) => c.title || '--',
    sortValue: (c) => c.title ?? null,
  },
  { id: 'phone', label: 'Phone', width: 140, render: (c) => c.phone || '--' },
  {
    id: 'modified',
    label: 'Modified',
    width: 136,
    render: (c) => formatDate(c.modified),
    sortValue: (c) => c.modified,
  },
]

function ContactsTab({ detail, siteLabel, onAdd, records }: AccountTableProps) {
  const { contacts } = detail
  const [open, setOpen] = useState<string | null>(null)
  return (
    <TableTab title="Contacts" covers={allSites(siteLabel)}>
      <DataTable
        {...shared}
        toolbarEnd={<AddButton label="Add Contact" onClick={() => onAdd('contact')} />}
        label="Contacts"
        tableId="account-contacts"
        columns={contactColumns((c) => setOpen(c.id))}
        rows={contacts}
        getRowId={(c) => c.id}
        rowLabel={(c) => c.name}
        searchText={(c) => `${c.name} ${c.email} ${c.phone}`}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(contacts, 'No contacts yet.')}
      />
      <ContactWindow
        record={contacts.find((c) => c.id === open)}
        accountNumber={detail.account.accountNumber}
        onClose={() => setOpen(null)}
        actions={records}
      />
    </TableTab>
  )
}

const referralColumns = (open: (r: Referral) => void): Column<Referral>[] => [
  {
    id: 'name',
    label: 'Name',
    width: 150,
    render: (r) => (
      <TableButton opensRow onClick={() => open(r)}>
        {r.name}
      </TableButton>
    ),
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

const referralFilters: TableFilter<Referral>[] = [
  { id: 'type', label: 'Type', value: (r) => r.type ?? null, none: 'No type' },
  { id: 'relation', label: 'Relation', value: (r) => r.relation ?? null, none: 'No relation' },
]

function ReferralsTab({ detail, siteLabel, onAdd, canAddReferral = true, records }: AccountTableProps) {
  const { referrals } = detail
  const [open, setOpen] = useState<string | null>(null)
  return (
    <TableTab title="Referrals" covers={allSites(siteLabel)}>
      <DataTable
        {...shared}
        filterGroups={referralFilters}
        toolbarEnd={canAddReferral && <AddButton label="Add Referral" onClick={() => onAdd('referral')} />}
        label="Referrals"
        tableId="account-referrals"
        columns={referralColumns((r) => setOpen(r.id))}
        rows={referrals}
        getRowId={(r) => r.id}
        rowLabel={(r) => r.name}
        searchText={(r) => `${r.name} ${r.email} ${r.phone}`}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(referrals, 'No referrals yet.')}
      />
      <ReferralWindow
        record={referrals.find((r) => r.id === open)}
        accountNumber={detail.account.accountNumber}
        onClose={() => setOpen(null)}
        actions={records}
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
    label: 'Site Lead Status',
    width: 150,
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

/** The Filter box's groups for the account's sites, as on the Sites page. */
const siteFilters: TableFilter<SiteRow>[] = [
  { id: 'status', label: 'Site Lead Status', value: (s) => s.siteStatus },
  { id: 'type', label: 'Type', value: (s) => s.type },
  {
    id: 'needsYou',
    label: 'Needs You',
    choices: [
      { label: 'All', test: () => true },
      { label: 'Needs you', test: (s) => s.needsYou },
    ],
  },
  { id: 'modified', label: 'Last Modified', choices: dateChoices((s) => s.lastModified) },
]

/**
 * Every site on the account, each opening on its Details. Laid out like the Accounts page: the heading
 * and the tools sit over the table, which fills the window, so only its rows scroll.
 */
function SitesTab({ detail, onAddSite }: AccountTableProps) {
  const rows: SiteRow[] = detail.sites.map((s) => ({
    ...s,
    proposalCount: detail.proposals.filter((p) => p.siteNumber === s.siteNumber).length,
    orderCount: detail.orders.filter((o) => o.siteNumber === s.siteNumber).length,
    needsYou: siteNeedsYou(detail, s.siteNumber),
  }))
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flex: 1, minHeight: 0 }}>
      {/* The account's name is the page's h1. */}
      <Typography variant="h2" sx={{ px: accountCardPadding }}>
        Site List
      </Typography>
      <DataTable
        tools="above"
        fillHeight
        filterGroups={siteFilters}
        // The header's Add Proposal is the main button on this page.
        toolbarEnd={onAddSite && <AddButton label="Add Site" variant="outlined" onClick={onAddSite} />}
        rowOpensLink
        label="Sites"
        tableId="account-sites"
        columns={siteColumns}
        rows={rows}
        getRowId={(s) => s.siteNumber}
        rowLabel={(s) => s.address}
        searchText={(s) => `${s.address} ${s.siteNumber} ${s.siteStatus} ${s.siteName ?? ''}`}
        rowLines={2}
        initialSort={{ columnId: 'modified', direction: 'desc' }}
        emptyText={whenEmpty(rows, 'No sites yet.')}
      />
    </Box>
  )
}

type TableTabId = Exclude<AccountTab, 'details' | 'chats' | 'activity'>

const tabs: Record<TableTabId, (props: AccountTableProps) => ReactElement> = {
  sites: SitesTab,
  proposals: ProposalsTab,
  'design-requests': DesignRequestsTab,
  orders: OrdersTab,
  files: FilesTab,
  notes: NotesTab,
  contacts: ContactsTab,
  referrals: ReferralsTab,
}

/** The table behind each tab except Details and Chats, with the live portal's columns in the live order. */
export function AccountTable({ tab, ...props }: AccountTableProps & { tab: TableTabId }) {
  const Tab = tabs[tab]
  return <Tab {...props} />
}
