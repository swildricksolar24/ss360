import Button from '@mui/material/Button'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { PageHeader } from './PageHeader'

/** The top of every page: one h1, an optional count and the page's main actions. */
const meta = {
  title: 'Data/PageHeader',
  component: PageHeader,
  args: { title: 'Accounts', count: 24 },
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const WithCount: Story = {}
export const WithAction: Story = { args: { actions: <Button variant="contained">Add Account</Button> } }
export const WithSubtitle: Story = {
  args: { title: 'Sales', count: undefined, subtitle: 'Your commissions by agreement.' },
}
