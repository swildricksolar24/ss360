import type { Meta, StoryObj } from '@storybook/react-vite'
import { sites as allSites } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { SitePicker } from './SitePicker'

const byAccount = (accountNumber: string) => allSites.filter((s) => s.accountNumber === accountNumber)
const three = allSites.map((s) => byAccount(s.accountNumber)).find((group) => group.length > 2)!
const many = allSites.slice(0, 9)

/**
 * The boxes that switch the account page between its sites. In the account's side menu on wide
 * screens, under the contact details on smaller ones. Sample data is made up.
 */
const meta = {
  title: 'Pages/Dealer/Account/Site boxes',
  component: SitePicker,
  args: {
    sites: three,
    picked: three[0].siteNumber,
    linkTo: (site) => `/?site=${site}`,
    needsYou: (site) => site === three[0].siteNumber,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 222 }}>
        <Story />
      </div>
    ),
    withRouter('/'),
  ],
} satisfies Meta<typeof SitePicker>

export default meta
type Story = StoryObj<typeof meta>

export const ThreeSites: Story = {}
/** Longer lists scroll, starting at the picked site. */
export const ManySites: Story = { args: { sites: many, picked: many[7].siteNumber } }
/** One site has nothing to switch to, so its box isn't a link. */
export const OneSite: Story = { args: { sites: three.slice(0, 1) } }
