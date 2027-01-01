import type { Order } from '../../api/types'
import { StatusChip, type Column, type FilterField, type MenuAction } from '../../components/data'
import { formatDate, formatDateTime } from '../../lib/format'
import { DocumentChip } from './DocumentChip'
import { canAssign, canCancel, canHold } from './officeRules'
import { fixCount, openFixes } from './fixReasons'
import type { OrderOffice } from './useOrderOffice'

/** Live's filters on submitted orders. */
export const statusFilters: FilterField<Order>[] = [
  { label: 'Order', value: (o) => o.orderStatus },
  { label: 'Document', value: (o) => o.documentStatus },
  { label: 'Engineering', value: (o) => o.engineeringStatus },
]

export const unassigned = 'Unassigned'

/** The columns the office's tables share. */
export const officeColumns = {
  dealer: {
    id: 'dealer',
    label: 'Dealer',
    width: 190,
    render: (o) => o.dealer,
    sortValue: (o) => o.dealer,
  },
  rep: {
    id: 'rep',
    label: 'Account Rep',
    width: 124,
    render: (o) => o.accountRep,
    sortValue: (o) => o.accountRep,
  },
  type: { id: 'type', label: 'Type', width: 92, render: (o) => o.type, sortValue: (o) => o.type },
  processor: {
    id: 'processor',
    label: 'Processor',
    width: 136,
    render: (o) => o.processor ?? unassigned,
    sortValue: (o) => o.processor,
  },
  accepted: {
    id: 'accepted',
    label: 'Accepted',
    width: 124,
    render: (o) => formatDate(o.acceptedOn),
    sortValue: (o) => o.acceptedOn,
  },
  submitted: {
    id: 'submitted',
    label: 'Submitted',
    width: 142,
    render: (o) => formatDateTime(o.submittedOn),
    sortValue: (o) => o.submittedOn,
  },
  status: {
    id: 'status',
    label: 'Order Status',
    width: 162,
    render: (o) => <StatusChip label={o.orderStatus} />,
    sortValue: (o) => o.orderStatus,
  },
  documents: {
    id: 'documents',
    label: 'Document Status',
    width: 146,
    render: (o) => <StatusChip label={o.documentStatus} />,
    sortValue: (o) => o.documentStatus,
  },
  engineering: {
    id: 'engineering',
    label: 'Engineering Status',
    width: 160,
    render: (o) => <StatusChip label={o.engineeringStatus} />,
    sortValue: (o) => o.engineeringStatus,
  },
  agreement: {
    id: 'agreement',
    label: 'Agreement',
    width: 160,
    render: (o) => <DocumentChip status={o.agreement} />,
    sortValue: (o) => o.agreement,
  },
  utility: {
    id: 'utility',
    label: 'Utility Packet',
    width: 160,
    render: (o) => <DocumentChip status={o.utilityPacket} />,
    sortValue: (o) => o.utilityPacket,
  },
  ready: {
    id: 'status',
    label: 'Order Status',
    width: 118,
    // Accepted is all it takes: documents, files and notes can follow.
    render: () => <StatusChip label="Ready" />,
  },
  fixes: {
    id: 'fixes',
    label: 'Dealer Fixes',
    width: 106,
    render: (o) => (o.fixes.length ? fixCount(o.fixes) : '--'),
    sortValue: (o) => (o.fixes.length ? openFixes(o.fixes).length : null),
  },
} satisfies Record<string, Column<Order>>

/** Both documents have gone out. Approval needs them signed, submitting doesn't. */
export const documentsSent = (o: Pick<Order, 'agreement' | 'utilityPacket'>) =>
  o.agreement !== 'Not Sent' && o.utilityPacket !== 'Not Sent'

/** The three dots at the end of a submitted order's row. */
export const orderMenu = {
  assign: (o: Order, office: OrderOffice): MenuAction => ({
    label: 'Assign To',
    onSelect: () => office.assign([o]),
    disabled: !canAssign(o.orderStatus),
  }),
  cancel: (o: Order, office: OrderOffice): MenuAction => ({
    label: 'Cancel Order',
    onSelect: () => office.cancel([o]),
    disabled: !canCancel(o.orderStatus),
  }),
  hold: (o: Order, office: OrderOffice): MenuAction =>
    o.orderStatus === 'Hold'
      ? { label: 'Remove Hold', onSelect: () => office.unhold([o]) }
      : {
          label: 'Place on Hold',
          onSelect: () => office.hold([o]),
          disabled: !canHold(o.orderStatus),
        },
}
