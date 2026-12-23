import type { Meta, StoryObj } from '@storybook/react-vite'
import { userEvent, within } from 'storybook/test'
import { dealershipOf } from '../../mocks/data/dealerships'
import { every } from '../../mocks/data/everyDealer'
import { officeStub, proposalOfficeStub } from '../../test/officeStubs'
import { withRouter } from '../../test/withRouter'
import { DrmDashboardView } from './DrmDashboardView'
import { RecordSearch } from './RecordSearch'

const theirs = ({ accountNumber }: { accountNumber: string }) =>
  dealershipOf(accountNumber).drm === 'Sam Whitaker'

/** The dealer relationship manager's home: five cards, each with its list (live: /drmDashboard). Sample data is made up. */
const meta = {
  title: 'Pages/DRM/Dashboard',
  component: DrmDashboardView,
  args: {
    data: {
      orders: every.orders.filter(theirs),
      toAccept: every.proposals
        .filter((p) => p.status === 'Sent' && theirs(p))
        .map((p) => ({ ...p, dealer: dealershipOf(p.accountNumber).company, planName: 'Sample plan' })),
      payments: every.entries
        .filter((e) => e.amount < 0 && theirs(e))
        .slice(0, 4)
        .map((e) => ({
          ...e,
          dealer: dealershipOf(e.accountNumber).company,
          accountRep: 'Casey Morgan',
          type: 'Payment',
          amount: -e.amount,
          category: 'Commission',
          appliedTo: 'M1',
          enteredOn: e.postedOn,
        })),
    },
    search: <RecordSearch />,
    office: officeStub,
    proposalOffice: proposalOfficeStub,
  },
  decorators: [withRouter('/dashboard')],
} satisfies Meta<typeof DrmDashboardView>

export default meta
type Story = StoryObj<typeof meta>

const picking = (name: RegExp): Story => ({
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name }))
  },
})
export const DocumentsNotSent: Story = {}
export const ReadyToSubmit = picking(/Orders ready to submit/)
export const RequiresAttention = picking(/requires attention/)
export const ManuallyAccept = picking(/manually accepted/)
export const Commissions = picking(/Sales commissions/)
export const Empty: Story = { args: { data: { orders: [], toAccept: [], payments: [] } } }
