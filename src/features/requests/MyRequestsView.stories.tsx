import type { Meta, StoryObj } from '@storybook/react-vite'
import type { MyRequest } from '../../api/types'
import { designRequests } from '../../mocks/data/designRequests'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { MyRequestsView } from './MyRequestsView'

const requests: MyRequest[] = designRequests().map(({ request, form }) => {
  const site = every.sites.find((s) => s.siteNumber === form.siteNumber)!
  return {
    ...request,
    siteNumber: site.siteNumber,
    accountNumber: site.accountNumber,
    customer: site.name,
    address: site.address,
  }
})

/** A dealer's own requests (live has none: the dealer only sends them). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Design Requests',
  component: MyRequestsView,
  parameters: { layout: 'fullscreen' },
  args: { requests },
  decorators: [
    withRouter('/requests'),
    (Story) => (
      <div style={{ height: 640, display: 'flex', flexDirection: 'column', padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MyRequestsView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Empty: Story = { args: { requests: [] } }
