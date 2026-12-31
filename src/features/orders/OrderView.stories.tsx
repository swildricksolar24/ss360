import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Order } from '../../api/types'
import { accountDetail, orders } from '../../mocks/data/dealer'
import { orderDetail } from '../../mocks/data/orderDetail'
import { findProposal } from '../../mocks/data/proposalStore'
import { InsideAccount } from '../../test/InsideAccount'
import { withRouter } from '../../test/withRouter'
import { OrderView } from './OrderView'

/** The first sample order like this, and the proposal it came from. */
function sample(test: (o: Order) => boolean) {
  const order = orders.find(test)!
  const { account } = accountDetail(order.accountNumber)!
  const record = findProposal(order.proposalNumber)!
  return {
    detail: orderDetail(order, record),
    saved: {
      ...record,
      acceptedForSite: [],
      signers: { agreement: account.email, utilityPacket: account.email },
    },
  }
}

/**
 * A submitted order, which opens inside its account (live: /accountSetup/:id/site/:siteId/sales/:orderId/…).
 * Everything on it is to read. Dates, prices and statuses are made up.
 */
const meta = {
  title: 'Pages/Dealer/Account/Order',
  component: OrderView,
  parameters: { layout: 'fullscreen' },
  args: {
    ...sample((o) => o.orderStatus === 'Approved'),
    tab: 'overview',
    onTab: () => {},
    onRefresh: async () => {},
  },
  decorators: [withRouter()],
} satisfies Meta<typeof OrderView>

export default meta
type Story = StoryObj<typeof meta>

/** As it is on the page: under the account's own card. */
export const InsideItsAccount: Story = {
  args: { tab: 'commission' },
  render: (args) => (
    <InsideAccount {...args.detail.order} tab="orders">
      <OrderView {...args} />
    </InsideAccount>
  ),
}
export const Overview: Story = {}
/** What the office has checked. All of it, once the order is approved. */
export const ProcessingChecklist: Story = { args: { tab: 'checklist' } }
/** Sent back: the office's note says why. */
export const ProcessingChecklistSentBack: Story = {
  args: { ...sample((o) => o.orderStatus === 'Attention Required'), tab: 'checklist' },
}
/** Four phases. The tasks under way start open. */
export const ProjectManagement: Story = { args: { tab: 'project' } }
/** Just submitted, so nearly everything is still ahead. */
export const ProjectManagementEarly: Story = {
  args: { ...sample((o) => o.orderStatus === 'Under Review'), tab: 'project' },
}
export const Commission: Story = { args: { tab: 'commission' } }
/** A card at the top leads to the proposal, where the order is fixed. */
export const RequiresAttention: Story = { args: sample((o) => o.orderStatus === 'Attention Required') }
