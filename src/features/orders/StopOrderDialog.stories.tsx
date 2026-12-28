import type { Meta, StoryObj } from '@storybook/react-vite'
import { every } from '../../mocks/data/everyDealer'
import { StopOrderDialog } from './StopOrderDialog'

const reviewing = every.orders.filter((o) => o.orderStatus === 'Under Review')

/** Cancel Order and Place on Hold, in live's words. */
const meta = {
  title: 'Pages/Order Processor Admin/Cancel or Hold Order',
  component: StopOrderDialog,
  args: {
    kind: 'cancel',
    orders: reviewing.slice(0, 1),
    onConfirm: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof StopOrderDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Cancel: Story = {}
export const Hold: Story = { args: { kind: 'hold' } }
export const CancelSeveral: Story = { args: { orders: reviewing.slice(0, 3) } }
export const HoldSeveral: Story = { args: { kind: 'hold', orders: reviewing.slice(0, 3) } }
