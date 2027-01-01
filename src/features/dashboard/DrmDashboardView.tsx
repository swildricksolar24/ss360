import type { ReactNode } from 'react'
import type { CommissionPayment, DrmDashboard, Order } from '../../api/types'
import { DataTable, TableLink, useSelectFilters, type Column } from '../../components/data'
import { formatCurrency, formatDate } from '../../lib/format'
import { orderPath } from '../../lib/paths'
import { documentsSent, officeColumns } from '../orders/orderColumns'
import type { OrderOffice } from '../orders/useOrderOffice'
import type { ProposalOffice } from '../proposals/useProposalOffice'
import { QueueBoard } from './QueueBoard'
import { byProposal, dealerAndRep, queueTable } from './queueTable'
import { ToAccept, ToSubmit } from './queueTables'

export interface DrmDashboardViewProps {
  data: DrmDashboard
  /** Finds any of their dealers' accounts, sites and proposals. */
  search: ReactNode
  office: Pick<OrderOffice, 'proposalHistory'>
  proposalOffice: ProposalOffice
}

/** The dealer relationship manager's home: where their dealers' orders are stuck, and what was paid. */
export function DrmDashboardView({ data, search, office, proposalOffice }: DrmDashboardViewProps) {
  const pending = data.orders.filter((o) => o.orderStatus === 'Pending Submission')
  const notSent = pending.filter((o) => !documentsSent(o))
  const attention = data.orders.filter((o) => o.orderStatus === 'Attention Required')
  const shared = { office, proposalOffice, filterBy: dealerAndRep }
  // Live's cards, in its order and words.
  return (
    <QueueBoard
      search={search}
      queues={[
        {
          id: 'notSent',
          label: 'Documents not sent',
          description:
            'Either the Installation Agreement or Utility Packet has not been sent for an Accepted Proposal.',
          value: notSent.length,
          table: (
            <ToSubmit
              {...shared}
              label="Documents not sent"
              tableId="drm-dashboard-not-sent"
              rows={notSent}
              sending={{ agreement: 'Install Agreement', utilityPacket: 'Utility Packet' }}
            />
          ),
        },
        {
          id: 'ready',
          label: 'Orders ready to submit',
          description:
            'Accepted proposals whose order has not been submitted for processing. The documents can be sent before or after.',
          value: pending.length,
          table: (
            <ToSubmit
              {...shared}
              label="Orders ready to submit"
              tableId="drm-dashboard-ready"
              rows={pending}
            />
          ),
        },
        {
          id: 'attention',
          label: 'Order submitted requires attention',
          description:
            "There is an issue with either Documents or Engineering that requires the Sales Rep's attention for the order to be approved.",
          value: attention.length,
          table: <NeedAttention rows={attention} />,
        },
        {
          id: 'manualAccept',
          label: 'Proposals must be manually accepted',
          description:
            'The customer has accepted the proposal on their end but it must be “manually accepted” by the Sales Rep in order to proceed.',
          value: data.toAccept.length,
          table: (
            <ToAccept
              {...shared}
              label="Proposals must be manually accepted"
              tableId="drm-dashboard-accept"
              rows={data.toAccept}
            />
          ),
        },
        {
          id: 'commissions',
          label: 'Sales commissions Last 15 days',
          description: 'Commissions that have been paid by the installer in the last 15 days.',
          value: formatCurrency(data.payments.reduce((sum, p) => sum + p.amount, 0)),
          table: <Payments rows={data.payments} />,
        },
      ]}
    />
  )
}

const attentionColumns: Column<Order>[] = [
  officeColumns.dealer,
  officeColumns.rep,
  {
    id: 'name',
    label: 'Account Name',
    width: 150,
    render: (o) => <TableLink to={orderPath(o, 'commission')}>{o.name}</TableLink>,
    sortValue: (o) => o.name,
  },
  officeColumns.submitted,
  officeColumns.documents,
  officeColumns.engineering,
  officeColumns.fixes,
]

function NeedAttention({ rows }: { rows: Order[] }) {
  const picks = useSelectFilters(rows, dealerAndRep)
  return (
    <DataTable
      {...queueTable}
      getRowId={byProposal}
      tableId="drm-dashboard-attention"
      label="Order submitted requires attention"
      columns={attentionColumns}
      rows={picks.rows}
      allRows={rows}
      initialSort={{ columnId: 'submitted', direction: 'desc' }}
      filters={picks.filters}
      filtersActive={picks.active}
      onClearFilters={picks.clear}
    />
  )
}

const paymentColumns: Column<CommissionPayment>[] = [
  { id: 'dealer', label: 'Dealer', width: 130, render: (p) => p.dealer, sortValue: (p) => p.dealer },
  {
    id: 'number',
    label: 'Agreement #',
    width: 108,
    render: (p) => <TableLink to={orderPath(p, 'commission')}>{p.agreementNumber}</TableLink>,
    sortValue: (p) => p.agreementNumber,
  },
  {
    id: 'rep',
    label: 'Account Rep',
    width: 98,
    render: (p) => p.accountRep,
    sortValue: (p) => p.accountRep,
  },
  { id: 'name', label: 'Account Name', width: 112, render: (p) => p.name, sortValue: (p) => p.name },
  { id: 'type', label: 'Payment Type', width: 104, render: (p) => p.type, sortValue: (p) => p.type },
  {
    id: 'amount',
    label: 'Amount',
    width: 98,
    align: 'right',
    render: (p) => formatCurrency(p.amount),
    sortValue: (p) => p.amount,
  },
  {
    id: 'category',
    label: 'Category',
    width: 124,
    render: (p) => p.category,
    sortValue: (p) => p.category,
  },
  {
    id: 'appliedTo',
    label: 'Applied To',
    width: 92,
    render: (p) => p.appliedTo,
    sortValue: (p) => p.appliedTo,
  },
  {
    id: 'entered',
    label: 'Entry Date',
    width: 124,
    render: (p) => formatDate(p.postedOn),
    sortValue: (p) => p.postedOn,
  },
]

function Payments({ rows }: { rows: CommissionPayment[] }) {
  const picks = useSelectFilters(rows, dealerAndRep)
  return (
    <DataTable
      {...queueTable}
      getRowId={(p) => p.id}
      tableId="drm-dashboard-commissions"
      label="Sales commissions Last 15 days"
      columns={paymentColumns}
      rows={picks.rows}
      allRows={rows}
      initialSort={{ columnId: 'entered', direction: 'desc' }}
      filters={picks.filters}
      filtersActive={picks.active}
      onClearFilters={picks.clear}
    />
  )
}
