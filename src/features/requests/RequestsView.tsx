import Box from '@mui/material/Box'
import { useState } from 'react'
import type { DesignRequest } from '../../api/types'
import {
  ActionsMenu,
  DataTable,
  PageHeader,
  PageTabs,
  StatusChip,
  TableLink,
  type Column,
} from '../../components/data'
import { formatDateTime } from '../../lib/format'
import { requestPath } from '../../lib/paths'

const column = {
  number: {
    id: 'number',
    label: 'Request Number',
    width: 165,
    render: (r) => <TableLink to={requestPath(r.requestNumber)}>{r.requestNumber}</TableLink>,
    sortValue: (r) => r.requestNumber,
    defaultFrozen: true,
  },
  type: {
    id: 'type',
    label: 'Request Type',
    width: 160,
    render: (r) => r.type,
    sortValue: (r) => r.type,
  },
  proposal: {
    id: 'proposal',
    label: 'Proposal Number',
    width: 155,
    render: (r) => r.proposalNumber ?? '--',
    sortValue: (r) => r.proposalNumber,
  },
  requested: {
    id: 'requested',
    label: 'Requested On',
    width: 190,
    render: (r) => formatDateTime(r.requestedOn),
    sortValue: (r) => r.requestedOn,
  },
  rep: {
    id: 'rep',
    label: 'Account Rep',
    width: 135,
    render: (r) => r.accountRep,
    sortValue: (r) => r.accountRep,
  },
  started: {
    id: 'started',
    label: 'Started On',
    width: 165,
    render: (r) => (r.startedOn ? formatDateTime(r.startedOn) : '--'),
    sortValue: (r) => r.startedOn,
  },
  completed: {
    id: 'completed',
    label: 'Completed On',
    width: 165,
    render: (r) => (r.completedOn ? formatDateTime(r.completedOn) : '--'),
    sortValue: (r) => r.completedOn,
  },
  designer: {
    id: 'designer',
    label: 'Designer',
    width: 135,
    render: (r) => r.designer ?? 'Unassigned',
    sortValue: (r) => r.designer,
  },
  status: {
    id: 'status',
    label: 'Status',
    width: 125,
    render: (r) => <StatusChip label={r.status} />,
    sortValue: (r) => r.status,
  },
} satisfies Record<string, Column<DesignRequest>>

const { number, type, proposal, requested, rep, started, completed, designer, status } = column

/** For the tabs with two dates: their times go on a second line, so Status fits beside the row menu. */
const requestedNarrow = { ...requested, width: 165 }

/** Live's tabs, each with its own columns. Status closes every one; live only has it on the last tab. */
const tabs = [
  {
    value: 'new',
    label: 'New',
    statuses: ['New'],
    columns: [number, type, proposal, requested, rep, status],
  },
  {
    value: 'progress',
    label: 'In Progress',
    statuses: ['In Progress'],
    columns: [number, proposal, requestedNarrow, rep, started, designer, status],
  },
  {
    value: 'done',
    label: 'Completed / Canceled',
    statuses: ['Completed', 'Canceled'],
    columns: [number, proposal, requestedNarrow, rep, completed, designer, status],
  },
] as const satisfies {
  value: string
  label: string
  statuses: DesignRequest['status'][]
  columns: Column<DesignRequest>[]
}[]

export interface RequestsViewProps {
  requests: DesignRequest[]
  /** Whoever is signed in, whose requests can be given up again. */
  me: string
  onView: (requestNumber: string) => void
  onStart: (requestNumber: string) => void
  onAssign: (request: DesignRequest) => void
  onCancel: (requestNumber: string) => void
}

/** The dealers' design requests, for the office: waiting, being worked on, and done. */
export function RequestsView({ requests, me, onView, onStart, onAssign, onCancel }: RequestsViewProps) {
  const [picked, setPicked] = useState<(typeof tabs)[number]['value']>('new')
  const inTab = (t: (typeof tabs)[number]) =>
    requests.filter((r) => (t.statuses as readonly string[]).includes(r.status))
  const tab = tabs.find((t) => t.value === picked)!
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Request" count={requests.length} />
      <PageTabs
        label="Request status"
        value={picked}
        onChange={setPicked}
        tabs={tabs.map((t) => ({ value: t.value, label: t.label, count: inTab(t).length }))}
      />
      <DataTable
        key={tab.value}
        tableId={`requests-${tab.value}`}
        label={`${tab.label} requests`}
        columns={[...tab.columns]}
        rows={inTab(tab)}
        getRowId={(r) => r.requestNumber}
        searchText={(r) => `${r.requestNumber} ${r.proposalNumber ?? ''} ${r.accountRep} ${r.designer ?? ''}`}
        searchPlaceholder="Search rep or #"
        initialSort={{ columnId: 'requested', direction: 'desc' }}
        pageSizes={[50, 100]}
        emptyText="No records available"
        rowActions={{
          width: 56,
          render: (r) => (
            <ActionsMenu
              dots
              label={`Actions for ${r.requestNumber}`}
              actions={[
                { label: 'View', onSelect: () => onView(r.requestNumber) },
                ...(r.status === 'New'
                  ? [{ label: 'Start Design', onSelect: () => onStart(r.requestNumber) }]
                  : []),
                ...(r.status === 'In Progress'
                  ? [
                      {
                        label: r.designer === me ? 'Unassign from Me' : 'Assign to Me',
                        onSelect: () => onAssign(r),
                      },
                    ]
                  : []),
                ...(r.completedOn ? [] : [{ label: 'Cancel', onSelect: () => onCancel(r.requestNumber) }]),
              ]}
            />
          ),
        }}
      />
    </Box>
  )
}
