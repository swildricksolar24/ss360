import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import type { Account } from '../../api/types'
import { accounts } from '../../mocks/data/dealer'
import { formatDate } from '../../lib/format'
import { DataTable, type Column } from './DataTable'
import { SelectFilter } from './Filters'
import { StatusChip } from './StatusChip'

const columns: Column<Account>[] = [
  { id: 'number', label: 'Account #', render: (a) => a.accountNumber, sortValue: (a) => a.accountNumber },
  { id: 'name', label: 'Name', render: (a) => a.name, sortValue: (a) => a.name },
  { id: 'rep', label: 'Account Rep', render: (a) => a.accountRep },
  {
    id: 'modified',
    label: 'Last Modified',
    render: (a) => formatDate(a.lastModified),
    sortValue: (a) => a.lastModified,
  },
  { id: 'status', label: 'Status', render: (a) => <StatusChip label={a.status} /> },
]

function Demo({ rows }: { rows: Account[] }) {
  const [status, setStatus] = useState<'all' | 'Active' | 'Inactive'>('all')
  return (
    <DataTable
      label="Accounts"
      columns={columns}
      rows={rows.filter((a) => status === 'all' || a.status === status)}
      getRowId={(a) => a.accountNumber}
      searchText={(a) => a.name}
      searchPlaceholder="Search name"
      filters={
        <SelectFilter
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All' },
            { value: 'Active', label: 'Active' },
            { value: 'Inactive', label: 'Inactive' },
          ]}
        />
      }
      filtersActive={status !== 'all'}
      onClearFilters={() => setStatus('all')}
    />
  )
}

/**
 * The list table used on every Dealer page: search, filters, "Clear All", sortable headers and
 * "Showing 1 to 10 of N entries". Wide tables scroll sideways inside the card.
 */
const meta = {
  title: 'Data/DataTable',
  component: Demo,
  args: { rows: accounts },
} satisfies Meta<typeof Demo>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Empty: Story = { args: { rows: [] } }
