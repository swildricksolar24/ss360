import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import type { Account } from '../../api/types'
import { accounts } from '../../mocks/data/dealer'
import { formatDate } from '../../lib/format'
import { DataTable, type Column } from './DataTable'
import { SelectFilter } from './Filters'
import { StatusChip } from './StatusChip'

const columns: Column<Account>[] = [
  {
    id: 'number',
    label: 'Account #',
    width: 115,
    render: (a) => a.accountNumber,
    sortValue: (a) => a.accountNumber,
  },
  { id: 'name', label: 'Name', width: 182, render: (a) => a.name, sortValue: (a) => a.name },
  { id: 'rep', label: 'Account Rep', width: 134, render: (a) => a.accountRep },
  {
    id: 'modified',
    label: 'Last Modified',
    width: 136,
    render: (a) => formatDate(a.lastModified),
    sortValue: (a) => a.lastModified,
  },
  { id: 'status', label: 'Status', width: 87, render: (a) => <StatusChip label={a.status} /> },
]

function Demo({ rows, tableId }: { rows: Account[]; tableId?: string }) {
  const [status, setStatus] = useState<'all' | 'Active' | 'Inactive'>('all')
  return (
    <DataTable
      label="Accounts"
      tableId={tableId}
      allRows={rows}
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
export const WithActions: Story = { args: { tableId: 'story' } }
/** In a narrow space the frozen columns stay put while the rest scroll under them. */
export const FrozenColumns: Story = {
  args: { tableId: 'story-frozen' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 520 }}>
        <Story />
      </div>
    ),
  ],
  beforeEach: () => {
    localStorage.setItem(
      'ss360-columns-story-frozen',
      JSON.stringify([
        { id: 'number', visible: true, frozen: true },
        { id: 'name', visible: true, frozen: false },
      ]),
    )
    return () => localStorage.removeItem('ss360-columns-story-frozen')
  },
  play: ({ canvas }) => {
    canvas.getByRole('table').parentElement!.scrollLeft = 120
  },
}
