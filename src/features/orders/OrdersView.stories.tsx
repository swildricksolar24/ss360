import type { Meta, StoryObj } from '@storybook/react-vite'
import { orders } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { OrdersView } from './OrdersView'

/** Orders, split into Pending Submission and Submitted (live: /salesOrdersList). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Orders',
  component: OrdersView,
  args: { orders: orders },
  decorators: [withRouter('/orders')],
} satisfies Meta<typeof OrdersView>

export default meta
export const Default: StoryObj<typeof meta> = {}
/** Submitted orders have columns and filters of their own. */
export const Submitted: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => userEvent.click(canvas.getByRole('tab', { name: /^Submitted/ })),
}
