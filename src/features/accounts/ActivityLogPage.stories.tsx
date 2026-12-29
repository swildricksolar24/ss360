import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, accounts, sites } from '../../mocks/data/dealer'
import { InsideAccount } from '../../test/InsideAccount'
import { withRouter } from '../../test/withRouter'
import { ActivityLogView } from './ActivityLogPage'

const several = accounts.find((a) => a.siteCount === 3)!
const [site] = sites.filter((s) => s.accountNumber === several.accountNumber)

/** The whole Activity Log of a site, from "View Full List" under the account page's five latest. */
const meta = {
  title: 'Pages/Dealer/Activity Log',
  component: ActivityLogView,
  args: { detail: accountDetail(several.accountNumber)!, siteNumber: site.siteNumber },
  decorators: [withRouter()],
  render: (args) => (
    <InsideAccount accountNumber={several.accountNumber} siteNumber={args.siteNumber} tab="activity">
      <ActivityLogView {...args} />
    </InsideAccount>
  ),
} satisfies Meta<typeof ActivityLogView>

export default meta
type Story = StoryObj<typeof meta>

export const FullList: Story = {}
