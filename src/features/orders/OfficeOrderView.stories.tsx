import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Order } from '../../api/types'
import { every } from '../../mocks/data/everyDealer'
import { orderDetail } from '../../mocks/data/orderDetail'
import { recordOf } from '../../mocks/data/proposalStore'
import { officeStub } from '../../test/officeStubs'
import { withLeaveRouter } from '../../test/withRouter'
import { OfficeOrderView } from './OfficeOrderView'

function sample(status: Order['orderStatus']) {
  const order = every.orders.find((o) => o.orderStatus === status)!
  const record = recordOf(order.proposalNumber)!
  const { email } = every.accounts.find((a) => a.accountNumber === order.accountNumber)!
  return {
    detail: orderDetail(order, record),
    saved: { ...record, acceptedForSite: [], signers: { agreement: email, utilityPacket: email } },
  }
}

/** A submitted order as the office works on it, under its account's card. Sample data is made up. */
const meta = {
  title: 'Pages/Order Processor Admin/Order',
  component: OfficeOrderView,
  parameters: { layout: 'fullscreen' },
  args: {
    ...sample('Under Review'),
    tab: 'overview',
    onTab: () => {},
    onRefresh: async () => {},
    proposal: null,
    office: officeStub,
    onSaveReview: async () => {},
    onUpload: async () => {},
  },
  decorators: [withLeaveRouter],
} satisfies Meta<typeof OfficeOrderView>

export default meta
type Story = StoryObj<typeof meta>

export const Overview: Story = {}
export const ProcessingChecklist: Story = { args: { tab: 'checklist' } }
export const ChecklistNotStarted: Story = { args: { ...sample('Pending Review'), tab: 'checklist' } }
/** An approved order's answers can only be read. */
export const ChecklistApproved: Story = { args: { ...sample('Approved'), tab: 'checklist' } }
export const ChecklistRejected: Story = { args: { ...sample('Rejected'), tab: 'checklist' } }
export const Accounting: Story = { args: { tab: 'accounting' } }
export const ProjectManagement: Story = { args: { tab: 'project' } }
export const OnHold: Story = { args: sample('Hold') }
export const Canceled: Story = { args: sample('Canceled') }
