import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { userEvent, within } from 'storybook/test'
import { every } from '../../mocks/data/everyDealer'
import { officeStub, proposalOfficeStub } from '../../test/officeStubs'
import { withRouter } from '../../test/withRouter'
import { ProcessorOrdersView } from './ProcessorOrdersView'

/** Every dealer's orders (live: /orders). Tick several to assign, cancel or hold them together. Sample data is made up. */
const meta = {
  title: 'Pages/Order Processor Admin/Orders',
  component: ProcessorOrdersView,
  args: {
    orders: every.orders,
    office: officeStub,
    proposalOffice: proposalOfficeStub,
    selected: new Set<string>(),
    onSelectedChange: () => {},
  },
  render: function Render(args) {
    const [selected, setSelected] = useState(args.selected)
    return <ProcessorOrdersView {...args} selected={selected} onSelectedChange={setSelected} />
  },
  decorators: [withRouter('/orders')],
} satisfies Meta<typeof ProcessorOrdersView>

export default meta
type Story = StoryObj<typeof meta>

export const Submitted: Story = {}
/** The "Actions" button with two orders ticked. */
export const ActionsForSeveral: Story = {
  args: {
    selected: new Set(
      every.orders
        .filter((o) => o.orderStatus === 'Under Review')
        .slice(0, 2)
        .map((o) => o.proposalNumber),
    ),
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions (2)' }))
  },
}
export const PendingSubmission: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('tab', { name: /^Pending Submission/ }))
  },
}
