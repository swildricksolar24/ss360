import type { Meta, StoryObj } from '@storybook/react-vite'
import { every } from '../../mocks/data/everyDealer'
import { StopOrderDialog } from './StopOrderDialog'

/** Cancel Order and Place on Hold, in live's words. */
const meta = {
  title: 'Pages/Order Processor Admin/Cancel or Hold Order',
  component: StopOrderDialog,
  args: {
    kind: 'cancel',
    order: every.orders.find((o) => o.orderStatus === 'Under Review')!,
    onConfirm: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof StopOrderDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Cancel: Story = {}
export const Hold: Story = { args: { kind: 'hold' } }
