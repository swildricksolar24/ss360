import Box from '@mui/material/Box'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, accounts, orders } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { layout } from '../../theme'
import { AccountMenu } from './AccountMenu'
import { accountMenuItems, accountSiteSwitch } from './useAccountMenu'

const { accountNumber } = orders.find((o) => o.orderStatus === 'Attention Required')!
const items = accountMenuItems(accountNumber, 'details', accountDetail(accountNumber))
const site = accountSiteSwitch(accountNumber, 'details', accountDetail(accountNumber), null)
const single = accounts.find((a) => a.siteCount === 1)!.accountNumber

/** The open account's menu. The page frame picks the form that fits the screen. */
const meta = {
  title: 'Pages/Dealer/AccountMenu',
  component: AccountMenu,
  args: { items, site, form: 'column', title: accountNumber, onToggle: () => {} },
  decorators: [
    withRouter(),
    // The column fills the window's height beside the main menu.
    (Story) => (
      <Box sx={{ height: 560, bgcolor: 'st.page' }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof AccountMenu>

export default meta
type Story = StoryObj<typeof meta>

/**
 * A second side menu on a computer, beside the main one: Site (the site switch, List and the site's
 * pages) and Account (contacts and referrals). The sample account has several sites.
 */
export const Column: Story = {}
/** One site: no List, and the switch offers Add Site. */
export const OneSite: Story = {
  args: {
    items: accountMenuItems(single, 'details', accountDetail(single)),
    site: accountSiteSwitch(single, 'details', accountDetail(single), null),
    title: single,
  },
}
/** Folded to its icons, when the main menu is the open one or ] folds it. */
export const Folded: Story = { args: { collapsed: true } }
/** Under Accounts on phones and small tablets. Each shows its name on hover or focus. */
export const Icons: Story = {
  args: { form: 'icons' },
  render: (args) => (
    <Box sx={{ width: layout.sideNavCollapsedWidth, p: 1.5, bgcolor: 'st.rail' }}>
      <AccountMenu {...args} />
    </Box>
  ),
}
/** The names show before the counts have loaded. */
export const Loading: Story = { args: { items: accountMenuItems(accountNumber, 'details') } }
