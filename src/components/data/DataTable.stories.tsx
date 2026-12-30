import Button from '@mui/material/Button'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import type { Account } from '../../api/types'
import { accounts } from '../../mocks/data/dealer'
import { formatDate } from '../../lib/format'
import { DataTable, type Column } from './DataTable'
import { SelectFilter } from './Filters'
import { ListPage } from './ListPage'
import { dateChoices, type TableFilter } from './tableFilters'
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

const filterGroups: TableFilter<Account>[] = [
  { id: 'status', label: 'Status', value: (a) => a.status },
  { id: 'rep', label: 'Account Rep', value: (a) => a.accountRep },
  { id: 'modified', label: 'Last Modified', choices: dateChoices((a) => a.lastModified) },
]

function Demo({ rows, tableId, above }: { rows: Account[]; tableId?: string; above?: boolean }) {
  const [status, setStatus] = useState<'all' | 'Active' | 'Inactive'>('all')
  if (above) {
    return (
      <ListPage title="Accounts">
        <DataTable
          tools="above"
          fillHeight
          rowOpensLink
          selectAll
          filterGroups={filterGroups}
          label="Accounts"
          tableId={tableId}
          columns={columns}
          rows={rows}
          getRowId={(a) => a.accountNumber}
          searchText={(a) => a.name}
          initialSort={{ columnId: 'modified', direction: 'desc' }}
          actions={[]}
        />
      </ListPage>
    )
  }
  return (
    <DataTable
      label="Accounts"
      tableId={tableId}
      allRows={rows}
      columns={columns}
      rows={rows.filter((a) => status === 'all' || a.status === status)}
      getRowId={(a) => a.accountNumber}
      searchText={(a) => a.name}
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
/**
 * As on Accounts, Sites and Proposals: search, Filter, Sort and Actions on one line over the table,
 * the heading and column headings staying put while the rows scroll.
 */
export const ToolsAbove: Story = {
  args: { tableId: 'story-above', above: true },
  decorators: [
    (Story) => (
      <div style={{ height: 640, display: 'flex', flexDirection: 'column' }}>
        <Story />
      </div>
    ),
  ],
}
/**
 * As on an account's page: the same line of tools in the card, on a pale strip over the rows, with the
 * latest rows and "Show All" under them.
 */
export const ToolsOnStrip: Story = {
  render: ({ rows }) => (
    <DataTable
      tools="strip"
      preview={5}
      rowOpensLink
      filterGroups={filterGroups}
      label="Accounts"
      tableId="story-strip"
      columns={columns}
      rows={rows}
      getRowId={(a) => a.accountNumber}
      searchText={(a) => a.name}
      toolbarEnd={<Button variant="contained">Add Account</Button>}
    />
  ),
}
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
/** Too narrow for its table: the toggle beside Sort shows the rows as cards (here, already chosen). */
export const ToolsAboveAsCards: Story = {
  args: { tableId: 'story-cards', above: true },
  decorators: [
    (Story) => (
      <div style={{ height: 640, maxWidth: 640, display: 'flex', flexDirection: 'column' }}>
        <Story />
      </div>
    ),
  ],
  beforeEach: () => {
    localStorage.setItem('ss360-view-story-cards', 'cards')
    return () => localStorage.removeItem('ss360-view-story-cards')
  },
}
