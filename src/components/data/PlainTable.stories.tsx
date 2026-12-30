import type { Meta, StoryObj } from '@storybook/react-vite'
import { PlainTable, type PlainColumn } from './PlainTable'

interface Part {
  qty: number
  name: string
  model: string
}
const columns: PlainColumn<Part>[] = [
  { label: 'Qty', render: (p) => p.qty },
  { label: 'Description', render: (p) => p.name },
  { label: 'Model #', noWrap: true, render: (p) => p.model },
]

/** A short table to read, inside a card. For lists with search and paging, use DataTable. */
const meta = {
  title: 'Data/PlainTable',
  component: PlainTable<Part>,
  args: {
    label: 'Equipment',
    columns,
    rows: [
      { qty: 24, name: 'Solar panel (sample)', model: 'SAMPLE-A410' },
      { qty: 1, name: 'Home battery (sample)', model: 'SAMPLE-B13' },
    ],
    getRowId: (p) => p.model,
    emptyText: 'No equipment on this order.',
  },
} satisfies Meta<typeof PlainTable<Part>>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** With a last row that adds things up. */
export const Totals: Story = {
  args: {
    columns: columns.map((c, i) => ({ ...c, total: i === 0 ? 25 : i === 1 ? 'Total' : undefined })),
  },
}
/** Rows that can be picked with a click, under headings that ask for another order. */
export const Sortable: Story = {
  args: {
    columns: columns.map((c) => ({ ...c, sortId: c.label })),
    sort: { columnId: 'Qty', direction: 'desc' },
    onSort: () => {},
    onRowClick: () => {},
    isRowPicked: (p) => p.qty === 1,
  },
}
export const Empty: Story = { args: { rows: [] } }
