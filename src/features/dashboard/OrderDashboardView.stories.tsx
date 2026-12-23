import type { Meta, StoryObj } from '@storybook/react-vite'
import { userEvent, within } from 'storybook/test'
import { dealershipOf } from '../../mocks/data/dealerships'
import { every } from '../../mocks/data/everyDealer'
import { officeStub, proposalOfficeStub } from '../../test/officeStubs'
import { withRouter } from '../../test/withRouter'
import { OrderDashboardView } from './OrderDashboardView'

/** The office's home: five counts, each with its list (live: /dashboard). Sample data is made up. */
const meta = {
  title: 'Pages/Order Processor Admin/Dashboard',
  component: OrderDashboardView,
  args: {
    data: {
      orders: every.orders,
      toAccept: every.proposals
        .filter((p) => p.status === 'Sent')
        .map((p) => ({ ...p, dealer: dealershipOf(p.accountNumber).company, planName: 'Sample plan' })),
    },
    office: officeStub,
    proposalOffice: proposalOfficeStub,
  },
  decorators: [withRouter('/dashboard')],
} satisfies Meta<typeof OrderDashboardView>

export default meta
type Story = StoryObj<typeof meta>

const picking = (name: RegExp): Story => ({
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name }))
  },
})
export const PendingReview: Story = {}
export const UnderReview = picking(/Orders Under Review/)
export const PendingSubmission = picking(/Orders Pending Submission/)
export const ManuallyAccept = picking(/manually accepted/)
export const Empty: Story = { args: { data: { orders: [], toAccept: [] } } }
