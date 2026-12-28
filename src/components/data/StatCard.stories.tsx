import Box from '@mui/material/Box'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { StatCard } from './StatCard'

/** Dashboard number. Clickable cards filter the table; the selected one is filled Brand Slate. */
const meta = {
  title: 'Data/StatCard',
  component: StatCard,
  args: { value: 4, label: 'Documents not sent', onClick: fn() },
  decorators: [(Story) => <Box sx={{ width: 240 }}>{Story()}</Box>],
} satisfies Meta<typeof StatCard>

export default meta
type Story = StoryObj<typeof meta>

export const Filter: Story = {}
export const Selected: Story = { args: { selected: true } }
export const Figure: Story = { args: { value: '$12,400.00', label: 'Sales commissions', onClick: undefined } }
/** With a line under the number about what is in it. */
export const WithNote: Story = {
  args: { tone: 'warning', note: 'Oldest accepted Nov 26, 2026' },
}
/** Nothing in it. */
export const Empty: Story = { args: { value: 0, note: 'Nothing waiting' } }
