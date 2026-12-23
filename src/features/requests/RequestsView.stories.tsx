import type { Meta, StoryObj } from '@storybook/react-vite'
import { userEvent, within } from 'storybook/test'
import { designRequests } from '../../mocks/data/designRequests'
import { withRouter } from '../../test/withRouter'
import { RequestsView } from './RequestsView'

/** The dealers' design requests (live: /request). Sample data is made up. */
const meta = {
  title: 'Pages/Order Processor Admin/Request',
  component: RequestsView,
  args: {
    requests: designRequests().map((r) => r.request),
    me: 'Olive Porter',
    onView: () => {},
    onStart: () => {},
    onAssign: () => {},
    onCancel: () => {},
  },
  decorators: [withRouter('/requests')],
} satisfies Meta<typeof RequestsView>

export default meta
type Story = StoryObj<typeof meta>

const picking = (name: RegExp): Story => ({
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('tab', { name }))
  },
})
export const New: Story = {}
export const InProgress = picking(/^In Progress/)
export const CompletedOrCanceled = picking(/^Completed/)
