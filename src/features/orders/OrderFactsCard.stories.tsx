import type { Meta, StoryObj } from '@storybook/react-vite'
import { every } from '../../mocks/data/everyDealer'
import { orderDetail } from '../../mocks/data/orderDetail'
import { recordOf } from '../../mocks/data/proposalStore'
import { withRouter } from '../../test/withRouter'
import { OrderFactsCard } from './OrderFactsCard'

const order = every.orders.find((o) => o.orderStatus === 'Under Review')!
const account = every.accounts.find((a) => a.accountNumber === order.accountNumber)!

/** The card at the top of an order, in place of the account's own. Order Status opens its history. */
const meta = {
  title: 'Pages/Order Processor Admin/Order Facts',
  component: OrderFactsCard,
  args: {
    account,
    detail: orderDetail(order, recordOf(order.proposalNumber)!),
    rep: every.users.find((u) => u.name === account.accountRep),
  },
  decorators: [withRouter()],
} satisfies Meta<typeof OrderFactsCard>

export default meta
export const Default: StoryObj<typeof meta> = {}
