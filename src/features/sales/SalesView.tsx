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
  type Column,
  type DateRange,
} from '../../components/data'
import { formatCurrency, formatDate } from '../../lib/format'

const money = (
  value: (row: Commission) => number,
): Pick<Column<Commission>, 'render' | 'sortValue' | 'align'> => ({
  render: (c) => formatCurrency(value(c)),
  sortValue: value,
  align: 'right',
})

const summaryColumns: Column<Commission>[] = [
  {
    id: 'agreement',
    label: 'Agreement #',
    render: (c) => c.agreementNumber,
    sortValue: (c) => c.agreementNumber,
  },
  { id: 'rep', label: 'Account Rep', render: (c) => c.accountRep, sortValue: (c) => c.accountRep },
  { id: 'name', label: 'Name', render: (c) => c.name, sortValue: (c) => c.name },
  { id: 'net', label: 'Net Commission', ...money((c) => c.netCommission) },
  { id: 'paid', label: 'Paid', ...money((c) => c.paid) },
  { id: 'pending', label: 'Pending', ...money((c) => c.pending) },
  { id: 'status', label: 'Commission Status', render: (c) => <StatusChip label={c.status} /> },
]

// Entries columns are not on the Dealer map yet; these show one line per commission movement.
const entryColumns: Column<CommissionEntry>[] = [
  {
    id: 'agreement',
    label: 'Agreement #',
    render: (e) => e.agreementNumber,
    sortValue: (e) => e.agreementNumber,
  },
  { id: 'name', label: 'Name', render: (e) => e.name, sortValue: (e) => e.name },
  { id: 'description', label: 'Entry', render: (e) => e.description },
  {
    id: 'amount',
    label: 'Amount',
    render: (e) => formatCurrency(e.amount),
    sortValue: (e) => e.amount,
    align: 'right',
  },
  { id: 'posted', label: 'Posted On', render: (e) => formatDate(e.postedOn), sortValue: (e) => e.postedOn },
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
          label="Commission summary"
          columns={summaryColumns}
          rows={summary}
          getRowId={(c) => c.agreementNumber}
          searchText={(c) => `${c.agreementNumber} ${c.name} ${c.accountRep}`}
          searchPlaceholder="Search name or agreement #"
          filters={dateFilter}
          filtersActive={rangeSet}
          onClearFilters={() => setRange(emptyRange)}
        />
      ) : (
        <DataTable
          label="Commission entries"
          columns={entryColumns}
          rows={entries}
          getRowId={(e) => e.id}
          searchText={(e) => `${e.agreementNumber} ${e.name}`}
          searchPlaceholder="Search name or agreement #"
          initialSort={{ columnId: 'posted', direction: 'desc' }}
          filters={dateFilter}
          filtersActive={rangeSet}
          onClearFilters={() => setRange(emptyRange)}
        />
      )}
    </Box>
  )
}
