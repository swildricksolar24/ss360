import Button from '@mui/material/Button'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { dashboard } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { DashboardView } from './DashboardView'

/** Dealer home in the Round 12 layout: count cards ("Needs you" first and picked) over the picked list. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Dashboard',
  component: DashboardView,
  args: { data: dashboard, firstName: 'Dana', actions: <Button variant="contained">Add Account</Button> },
  decorators: [withRouter('/dashboard')],
} satisfies Meta<typeof DashboardView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const NothingToDo: Story = { args: { data: { commissionsLast30Days: 0, rows: [] } } }
