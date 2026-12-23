import type { Meta, StoryObj } from '@storybook/react-vite'
import { userEvent, within } from 'storybook/test'
import { salesReport } from '../../mocks/data/dealer'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { ReportsView } from './ReportsView'

/** Generate Sales Report, monthly or annually (live: /reports). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Reports',
  component: ReportsView,
  args: { report: salesReport },
  decorators: [withRouter('/reports')],
} satisfies Meta<typeof ReportsView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** A month with several projects. */
export const BusyMonth: Story = { args: { initialMonth: '2026-11' } }
/** One row for each month. */
export const Annually: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Annually' }))
  },
}
export const Empty: Story = { args: { report: { ...salesReport, projects: [] } } }
/** Order Processor Admin: every dealer's projects, with live's columns and filters for the office. */
export const ForTheOffice: Story = {
  args: { report: { projects: every.projects, bonusTiers: every.bonusTiers }, forOffice: true },
}
/** DRM: the office's filters with the dealer's columns. */
export const ForTheDrm: Story = { args: { ...ForTheOffice.args, forDrm: true } }
