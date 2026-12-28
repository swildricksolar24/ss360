import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Commission, CommissionEntry, CommissionStatus, SalesData } from '../../api/types'
import {
  DataTable,
  DateRangeFilter,
  emptyRange,
  inRange,
  PageHeader,
  PageTabs,
  SelectFilter,
  StatCard,
  StatusChip,
  TableLink,
  useSelectFilters,
  type Column,
  type DateRange,
} from '../../components/data'
import { formatCurrency, formatDate } from '../../lib/format'
import { orderPath } from '../../lib/paths'

const money = (
  value: (row: Commission) => number,
): Pick<Column<Commission>, 'render' | 'sortValue' | 'exportValue' | 'align'> => ({
  render: (c) => formatCurrency(value(c)),
  sortValue: value,
  exportValue: value,
  align: 'right',
})

/** The first two columns of both tables, as on Accounts. The number opens the order's commission. */
const agreementColumns = <T extends Commission | CommissionEntry>(): Column<T>[] => [
  {
    id: 'agreement',
    label: 'Agreement #',
    width: 132,
    render: (row) => <TableLink to={orderPath(row, 'commission')}>{row.agreementNumber}</TableLink>,
    sortValue: (row) => row.agreementNumber,
    defaultFrozen: true,
  },
  {
    id: 'name',
    label: 'Name',
    width: 130,
    render: (row) => row.name,
    sortValue: (row) => row.name,
    defaultFrozen: true,
  },
]

/** In Manage Columns, as on live. */
const orderStatusColumn: Column<Commission> = {
  id: 'order',
  label: 'Order Status',
  width: 170,
  render: (c) => (c.orderStatus ? <StatusChip label={c.orderStatus} /> : '--'),
  sortValue: (c) => c.orderStatus ?? null,
  defaultHidden: true,
}

const summaryColumns: Column<Commission>[] = [
  ...agreementColumns<Commission>(),
  {
    id: 'rep',
    label: 'Account Rep',
    width: 120,
    render: (c) => c.accountRep,
    sortValue: (c) => c.accountRep,
  },
  { id: 'net', label: 'Net Commission', width: 154, ...money((c) => c.netCommission) },
  { id: 'paid', label: 'Paid', width: 116, ...money((c) => c.paid) },
  { id: 'pending', label: 'Pending', width: 106, ...money((c) => c.pending) },
  orderStatusColumn,
  {
    id: 'status',
    label: 'Commission Status',
    width: 167,
    render: (c) => <StatusChip label={c.status} />,
    sortValue: (c) => c.status,
  },
]

type SalesTab = 'summary' | 'entries'

type StatusFilter = 'All' | CommissionStatus
const statusOptions = (['All', 'Pending', 'Partially Paid', 'Paid'] as const).map((value) => ({
  value,
  label: value,
}))

const date = <T,>(id: string, label: string, value: (row: T) => string | null | undefined): Column<T> => ({
  id,
  label,
  width: 124,
  render: (row) => formatDate(value(row) ?? undefined),
  sortValue: (row) => value(row) ?? null,
})

const [officeAgreement, officeName] = agreementColumns<Commission>()
const summaryColumn = (id: string) => summaryColumns.find((c) => c.id === id)!

/** Live's columns for the office, in its order. */
const officeSummaryColumns: Column<Commission>[] = [
  officeAgreement,
  summaryColumn('rep'),
  { ...officeName, defaultFrozen: false },
  {
    id: 'company',
    label: 'Site Company Name',
    width: 170,
    render: (c) => c.siteCompanyName ?? '--',
    sortValue: (c) => c.siteCompanyName ?? null,
  },
  ...['net', 'paid', 'pending'].map(summaryColumn),
  date('submitted', 'Submit Date', (c) => c.submittedOn),
  date('approved', 'Approve Date', (c) => c.approvedOn),
  orderStatusColumn,
  summaryColumn('status'),
]

const drmSummaryColumns = officeSummaryColumns.map((c) =>
  c.id === 'submitted' || c.id === 'approved' ? { ...c, defaultHidden: true } : c,
)

const paymentColumns: Column<CommissionEntry>[] = [
  {
    id: 'type',
    label: 'Payment Type',
    width: 134,
    render: (e) => e.type,
    sortValue: (e) => e.type,
  },
  {
    id: 'amount',
    label: 'Amount',
    width: 109,
    render: (e) => formatCurrency(e.amount),
    sortValue: (e) => e.amount,
    exportValue: (e) => e.amount,
    align: 'right',
  },
  {
    id: 'applied',
    label: 'Applied to',
    width: 110,
    render: (e) => e.appliedTo,
    sortValue: (e) => e.appliedTo,
  },
  {
    id: 'method',
    label: 'Payment Method',
    width: 154,
    render: (e) => e.method ?? '--',
    sortValue: (e) => e.method,
    defaultHidden: true,
  },
  {
    id: 'category',
    label: 'Category',
    width: 110,
    render: (e) => e.category,
    sortValue: (e) => e.category,
    defaultHidden: true,
  },
  date('posted', 'Entry Date', (e) => e.postedOn),
  { id: 'notes', label: 'Notes', width: 200, render: (e) => e.notes || '--', defaultHidden: true },
]

const [entryAgreement, entryName] = agreementColumns<CommissionEntry>()
const entryRep: Column<CommissionEntry> = {
  id: 'rep',
  label: 'Account Rep',
  width: 120,
  render: (e) => e.accountRep,
  sortValue: (e) => e.accountRep,
}
const entryColumns = [entryAgreement, entryName, entryRep, ...paymentColumns]
const officeEntryColumns: Column<CommissionEntry>[] = [
  entryAgreement,
  entryRep,
  { ...entryName, defaultFrozen: false },
  ...paymentColumns,
  {
    id: 'dealer',
    label: 'Dealer',
    width: 170,
    render: (e) => e.dealer ?? '--',
    sortValue: (e) => e.dealer ?? null,
    defaultHidden: true,
  },
]

export interface SalesViewProps {
  data: SalesData
  /** Every dealer's commissions, with live's columns for the office. */
  forOffice?: boolean
  /** Like the office's, for a DRM's own dealers, and without the two dates. */
  forDrm?: boolean
}

/** Commissions: totals, a per-agreement summary and the individual entries. */
export function SalesView({ data, forOffice = false, forDrm = false }: SalesViewProps) {
  const [tab, setTab] = useState<SalesTab>('summary')
  const [range, setRange] = useState<DateRange>(emptyRange)
  const [status, setStatus] = useState<StatusFilter>('All')
  const orders = useSelectFilters(data.summary, [
    { label: 'Order Status', value: (c) => c.orderStatus ?? null },
  ])
  const payments = useSelectFilters(data.entries, [{ label: 'Payment Type', value: (e) => e.type }])
  const inDates = data.summary.filter((c) => inRange(c.approvedOn, range))
  const summary = orders.rows.filter(
    (c) => inRange(c.approvedOn, range) && (status === 'All' || c.status === status),
  )
  const entries = payments.rows.filter((e) => inRange(e.postedOn, range))
  // The totals follow only the filters on screen, and Entries has no filters by status.
  const totaled = tab === 'summary' ? summary : inDates
  const total = (key: 'netCommission' | 'paid' | 'pending') => totaled.reduce((sum, c) => sum + c[key], 0)
  const dateFilter = <DateRangeFilter label="Date" value={range} onChange={setRange} />
  const rangeSet = range.from !== '' || range.to !== ''

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader
        title="Sales"
        subtitle={
          forDrm
            ? "Your dealers' commissions by agreement."
            : forOffice
              ? "Every dealer's commissions by agreement."
              : 'Your commissions by agreement.'
        }
      />
      <Box
        sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' } }}
      >
        <StatCard value={formatCurrency(total('netCommission'))} label="Net commission" />
        <StatCard value={formatCurrency(total('paid'))} label="Paid" />
        <StatCard value={formatCurrency(total('pending'))} label="Pending" />
      </Box>
      <PageTabs
        label="Commission view"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'summary', label: 'Summary', count: summary.length },
          { value: 'entries', label: 'Entries', count: entries.length },
        ]}
      />
      {tab === 'summary' ? (
        <DataTable
          // Keys keep each tab's sort, search and checked rows apart.
          key="summary"
          label="Commission summary"
          columns={forDrm ? drmSummaryColumns : forOffice ? officeSummaryColumns : summaryColumns}
          rows={summary}
          allRows={data.summary}
          tableId={forDrm ? 'drm-sales-summary' : forOffice ? 'office-sales-summary' : 'sales-summary'}
          getRowId={(c) => c.agreementNumber}
          searchText={(c) => `${c.agreementNumber} ${c.name} ${c.accountRep}`}
          searchPlaceholder="Search name or agreement #"
          shortSearch
          rowLines={2}
          initialSort={{ columnId: 'agreement', direction: 'desc' }}
          filters={
            <>
              <SelectFilter
                label="Commission Status"
                value={status}
                options={statusOptions}
                onChange={setStatus}
              />
              {orders.filters}
              {dateFilter}
            </>
          }
          filtersActive={rangeSet || status !== 'All' || orders.active}
          onClearFilters={() => {
            setRange(emptyRange)
            setStatus('All')
            orders.clear()
          }}
        />
      ) : (
        <DataTable
          key="entries"
          label="Commission entries"
          columns={forOffice ? officeEntryColumns : entryColumns}
          rows={entries}
          allRows={data.entries}
          tableId={forOffice ? 'office-sales-entries' : 'sales-entries'}
          getRowId={(e) => e.id}
          rowLabel={(e) => `${e.agreementNumber}, ${e.name}`}
          searchText={(e) => `${e.agreementNumber} ${e.name}`}
          searchPlaceholder="Search name or agreement #"
          shortSearch
          rowLines={2}
          initialSort={{ columnId: 'posted', direction: 'desc' }}
          filters={
            <>
              {payments.filters}
              {dateFilter}
            </>
          }
          filtersActive={rangeSet || payments.active}
          onClearFilters={() => {
            setRange(emptyRange)
            payments.clear()
          }}
        />
      )}
    </Box>
  )
}
