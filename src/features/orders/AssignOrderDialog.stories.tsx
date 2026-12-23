import type { Meta, StoryObj } from '@storybook/react-vite'
import type { UseQueryResult } from '@tanstack/react-query'
import { every } from '../../mocks/data/everyDealer'
import { workOf } from '../../mocks/data/orderWork'
import { processors } from '../../mocks/data/processors'
import { AssignOrderDialog } from './AssignOrderDialog'

const loaded = <T,>(data: T) => ({ data, isPending: false, isLoadingError: false }) as UseQueryResult<T>
const orders = every.orders.filter((o) => o.orderStatus === 'Under Review')

/** Gives orders to someone in the office. Everyone here is made up. */
const meta = {
  title: 'Pages/Order Processor Admin/Assign Order',
  component: AssignOrderDialog,
  args: {
    orders: orders.slice(0, 1),
    processors: loaded(processors),
    history: loaded(workOf(orders[0]).assignments),
    onAssign: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof AssignOrderDialog>

export default meta
type Story = StoryObj<typeof meta>

export const OneOrder: Story = {}
/** From the checked rows on Orders. */
export const SeveralOrders: Story = { args: { orders: orders.slice(0, 3), history: undefined } }
