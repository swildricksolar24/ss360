import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Commission, CommissionEntry, SalesData } from '../../api/types'
import {
  DataTable,
  DateRangeFilter,
  emptyRange,
  inRange,
  PageHeader,
  PageTabs,
  StatCard,
  StatusChip,
  TableLink,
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
  {
    id: 'status',
    label: 'Commission Status',
    width: 167,
    render: (c) => <StatusChip label={c.status} />,
    sortValue: (c) => c.status,
  },
]

// Entries columns are not on the Dealer map yet; these show one line per commission movement.
const entryColumns: Column<CommissionEntry>[] = [
  ...agreementColumns<CommissionEntry>(),
  { id: 'description', label: 'Entry', width: 177, render: (e) => e.description },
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
    id: 'posted',
    label: 'Posted On',
    width: 129,
    render: (e) => formatDate(e.postedOn),
    sortValue: (e) => e.postedOn,
  },
]

type SalesTab = 'summary' | 'entries'

/** Commissions: totals, a per-agreement summary and the individual entries. */
export function SalesView({ data }: { data: SalesData }) {
  const [tab, setTab] = useState<SalesTab>('summary')
  const [range, setRange] = useState<DateRange>(emptyRange)
  const summary = data.summary.filter((c) => inRange(c.approvedOn, range))
  const entries = data.entries.filter((e) => inRange(e.postedOn, range))
  const total = (key: 'netCommission' | 'paid' | 'pending') => summary.reduce((sum, c) => sum + c[key], 0)
  const dateFilter = <DateRangeFilter label="Date" value={range} onChange={setRange} />
  const rangeSet = range.from !== '' || range.to !== ''

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Sales" subtitle="Your commissions by agreement." />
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
          columns={summaryColumns}
          rows={summary}
          allRows={data.summary}
          tableId="sales-summary"
          getRowId={(c) => c.agreementNumber}
          searchText={(c) => `${c.agreementNumber} ${c.name} ${c.accountRep}`}
          searchPlaceholder="Search name or agreement #"
          shortSearch
          rowLines={2}
          initialSort={{ columnId: 'agreement', direction: 'desc' }}
          filters={dateFilter}
          filtersActive={rangeSet}
          onClearFilters={() => setRange(emptyRange)}
        />
      ) : (
        <DataTable
          key="entries"
          label="Commission entries"
          columns={entryColumns}
          rows={entries}
          allRows={data.entries}
          tableId="sales-entries"
          getRowId={(e) => e.id}
          rowLabel={(e) => `${e.agreementNumber}, ${e.name}`}
          searchText={(e) => `${e.agreementNumber} ${e.name}`}
          searchPlaceholder="Search name or agreement #"
          shortSearch
          rowLines={2}
          initialSort={{ columnId: 'posted', direction: 'desc' }}
          filters={dateFilter}
          filtersActive={rangeSet}
          onClearFilters={() => setRange(emptyRange)}
        />
      )}
    </Box>
  )
}
