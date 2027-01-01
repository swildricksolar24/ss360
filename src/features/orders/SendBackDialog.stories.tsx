import type { Meta, StoryObj } from '@storybook/react-vite'
import { every } from '../../mocks/data/everyDealer'
import { isFinanced, workOf } from '../../mocks/data/orderWork'
import { noAnswers } from './orderReview'
import { SendBackDialog } from './SendBackDialog'

const order = every.orders.find((o) => o.orderStatus === 'Under Review')!

/** Sends an order back to the dealer. Each reason that is checked becomes a to-do on their side. */
const meta = {
  title: 'Pages/Order Processor Admin/Send Order Back',
  component: SendBackDialog,

  args: { order, review: noAnswers, financed: isFinanced(order), onSend: async () => {}, onClose: () => {} },
} satisfies Meta<typeof SendBackDialog>

export default meta
type Story = StoryObj<typeof meta>

/** Nothing found by the checklist yet. */
export const Empty: Story = {}
/** The checklist's "No" answers start checked, with its notes. */
export const FromTheChecklist: Story = {
  args: (() => {
    const flagged = every.orders.find((o) => o.orderStatus === 'Attention Required')!
    return {
      order: { ...flagged, orderStatus: 'Under Review' as const, fixes: [] },
      review: workOf(flagged).review,
      financed: isFinanced(flagged),
    }
  })(),
}
