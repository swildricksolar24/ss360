import AssignmentInd from '@mui/icons-material/AssignmentInd'
import CancelOutlined from '@mui/icons-material/CancelOutlined'
import PauseCircleOutlined from '@mui/icons-material/PauseCircleOutlined'
import PlayCircleOutlined from '@mui/icons-material/PlayCircleOutlined'
import Box from '@mui/material/Box'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Order, OrderStatus } from '../../api/types'
import {
  ActionsMenu,
  DataTable,
  DateRangeFilter,
  emptyRange,
  inRange,
  PageHeader,
  PageTabs,
  TableLink,
  useSelectFilters,
  type Column,
  type DateRange,
  type TableAction,
} from '../../components/data'
import { orderPath, pendingOrderPath } from '../../lib/paths'
import type { ProposalOffice } from '../proposals/useProposalOffice'
import { canAssign, canCancel, canHold, isHeld, isSubmitted } from './officeRules'
import { officeColumns, orderMenu, statusFilters, unassigned } from './orderColumns'
import type { OrderOffice } from './useOrderOffice'

const nameColumn: Column<Order> = {
  id: 'name',
  label: 'Name',
  width: 130,
  render: (o) => o.name,
  sortValue: (o) => o.name,
}

/** Live's columns, in its order. */
const submittedColumns: Column<Order>[] = [
  {
    id: 'number',
    label: 'Agreement #',
    width: 160,
    render: (o) => <TableLink to={orderPath(o)}>{o.proposalNumber}</TableLink>,
    sortValue: (o) => o.proposalNumber,
    defaultFrozen: true,
  },
  officeColumns.type,
  nameColumn,
  officeColumns.processor,
  officeColumns.status,
  officeColumns.documents,
  officeColumns.engineering,
  officeColumns.submitted,
  officeColumns.rep,
  { ...officeColumns.dealer, defaultHidden: true },
]

const pendingColumns: Column<Order>[] = [
  officeColumns.rep,
  nameColumn,
  {
    id: 'number',
    label: 'Proposal #',
    width: 160,
    render: (o) => <TableLink to={pendingOrderPath(o)}>{o.proposalNumber}</TableLink>,
    sortValue: (o) => o.proposalNumber,
  },
  officeColumns.accepted,
  officeColumns.agreement,
  officeColumns.utility,
  { ...officeColumns.type, label: 'Proposal Type', width: 126 },
  officeColumns.ready,
  { ...officeColumns.dealer, defaultHidden: true },
]

const drmPendingColumns = pendingColumns.map((c) => (c.id === 'type' ? { ...c, defaultHidden: true } : c))

type OrdersTab = 'submitted' | 'pending'

export interface ProcessorOrdersViewProps {
  orders: Order[]
  office: OrderOffice
  proposalOffice: ProposalOffice
  /** The ticked submitted orders, by number. */
  selected: ReadonlySet<string>
  onSelectedChange: (selected: ReadonlySet<string>) => void
}

/** Every dealer's orders, for the office: those to review first, then those still to come. */
export function ProcessorOrdersView({ orders, ...actions }: ProcessorOrdersViewProps) {
  const [tab, setTab] = useState<OrdersTab>('submitted')
  const submitted = orders.filter((o) => isSubmitted(o.orderStatus))
  const pending = orders.filter((o) => !isSubmitted(o.orderStatus))
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Orders" count={orders.length} />
      <PageTabs
        label="Order status"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'submitted', label: 'Submitted', count: submitted.length },
          { value: 'pending', label: 'Pending Submission', count: pending.length },
        ]}
      />
      {tab === 'submitted' ? (
        <Submitted key="submitted" orders={submitted} {...actions} />
      ) : (
        <PendingOrders
          key="pending"
          orders={pending}
          office={actions.office}
          proposalOffice={actions.proposalOffice}
        />
      )}
    </Box>
  )
}

const shared = {
  getRowId: (o: Order) => o.proposalNumber,
  searchText: (o: Order) => `${o.name} ${o.proposalNumber} ${o.accountRep} ${o.dealer} ${o.processor ?? ''}`,
  searchPlaceholder: 'Search name, rep or #',
  rowLines: 2,
} as const

/** What the "Actions" button does with the ticked orders: the row menu's actions, for all of them at once. */
function tickedActions(ticked: Order[], office: OrderOffice): TableAction[] {
  const none = ticked.length === 0
  const all = (allowed: (status: OrderStatus) => boolean) =>
    !none && ticked.every((o) => allowed(o.orderStatus))
  return [
    {
      label: 'Assign To',
      icon: <AssignmentInd fontSize="small" />,
      onSelect: () => office.assign(ticked),
      disabled: !all(canAssign),
    },
    {
      label: 'Cancel Order',
      icon: <CancelOutlined fontSize="small" />,
      onSelect: () => office.cancel(ticked),
      disabled: !all(canCancel),
    },
    all(isHeld)
      ? {
          label: 'Remove Hold',
          icon: <PlayCircleOutlined fontSize="small" />,
          onSelect: () => office.unhold(ticked),
        }
      : {
          label: 'Place on Hold',
          icon: <PauseCircleOutlined fontSize="small" />,
          onSelect: () => office.hold(ticked),
          disabled: !all(canHold),
        },
  ]
}

/** Why some of those are off, if any are. */
function tickedHint(ticked: Order[]) {
  if (ticked.length === 0) return 'Check one or more orders first'
  if (ticked.every((o) => isHeld(o.orderStatus))) return 'Remove the hold to assign or cancel'
  if (ticked.some((o) => !canAssign(o.orderStatus))) return "On hold or canceled orders can't be changed"
  if (ticked.some((o) => !canHold(o.orderStatus))) return "Approved orders can't go on hold"
  return undefined
}

type TabProps = ProcessorOrdersViewProps

function Submitted({ orders, office, selected, onSelectedChange }: TabProps) {
  const navigate = useNavigate()
  const [range, setRange] = useState<DateRange>(emptyRange)
  const picks = useSelectFilters(orders, [
    ...statusFilters,
    { label: 'Type', value: (o) => o.type },
    { label: 'Processor', value: (o) => o.processor, none: unassigned },
    { label: 'Account Rep', value: (o) => o.accountRep },
  ])
  const ticked = orders.filter((o) => selected.has(o.proposalNumber))
  return (
    <DataTable
      {...shared}
      tableId="office-orders-submitted"
      label="Submitted orders"
      columns={submittedColumns}
      rows={picks.rows.filter((o) => inRange(o.submittedOn, range))}
      allRows={orders}
      initialSort={{ columnId: 'submitted', direction: 'desc' }}
      selected={selected}
      onSelectedChange={onSelectedChange}
      actions={tickedActions(ticked, office)}
      actionsHint={tickedHint(ticked)}
      rowActions={{
        width: 56,
        render: (o) => (
          <ActionsMenu
            dots
            label={`Actions for ${o.proposalNumber}`}
            actions={[
              orderMenu.assign(o, office),
              { label: 'View Order', onSelect: () => void navigate(orderPath(o)) },
              orderMenu.cancel(o, office),
              orderMenu.hold(o, office),
            ]}
          />
        ),
      }}
      filters={
        <>
          {picks.filters}
          <DateRangeFilter label="Submitted" value={range} onChange={setRange} />
        </>
      }
      filtersActive={picks.active || range.from !== '' || range.to !== ''}
      onClearFilters={() => {
        picks.clear()
        setRange(emptyRange)
      }}
    />
  )
}

interface PendingOrdersProps {
  orders: Order[]
  office: Pick<OrderOffice, 'proposalHistory'>
  proposalOffice: ProposalOffice
  /** On live a DRM's list leaves out the type. */
  forDrm?: boolean
}

/** The orders still to submit, with live's row menu. */
export function PendingOrders({ orders, office, proposalOffice, forDrm = false }: PendingOrdersProps) {
  const navigate = useNavigate()
  const picks = useSelectFilters(orders, [{ label: 'Account Rep', value: (o) => o.accountRep }])
  return (
    <DataTable
      {...shared}
      tableId={forDrm ? 'drm-orders-pending' : 'office-orders-pending'}
      label="Orders pending submission"
      columns={forDrm ? drmPendingColumns : pendingColumns}
      rows={picks.rows}
      allRows={orders}
      initialSort={{ columnId: 'accepted', direction: 'desc' }}
      filters={picks.filters}
      filtersActive={picks.active}
      onClearFilters={picks.clear}
      rowActions={{
        width: 56,
        render: (o) => (
          <ActionsMenu
            dots
            label={`Actions for ${o.proposalNumber}`}
            actions={[
              {
                label: 'Installation Agreement',
                onSelect: () => proposalOffice.sendDocument(o.proposalNumber, 'agreement'),
                disabled: o.agreement === 'Signed',
              },
              {
                label: 'Utility Packet',
                onSelect: () => proposalOffice.sendDocument(o.proposalNumber, 'utilityPacket'),
                disabled: o.utilityPacket === 'Signed',
              },
              { label: 'Submit Order', onSelect: () => proposalOffice.submitOrder(o.proposalNumber) },
              { label: 'View', onSelect: () => void navigate(pendingOrderPath(o)) },
              { label: 'Cancel', onSelect: () => proposalOffice.cancel(o.proposalNumber) },
              { label: 'View Proposal History', onSelect: () => office.proposalHistory(o) },
            ]}
          />
        ),
      }}
    />
  )
}
