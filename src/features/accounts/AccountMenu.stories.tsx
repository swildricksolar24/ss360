import Box from '@mui/material/Box'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, orders } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { layout } from '../../theme'
import { AccountMenu } from './AccountMenu'
import { accountMenuItems } from './useAccountMenu'

const { accountNumber } = orders.find((o) => o.orderStatus === 'Attention Required')!
const items = accountMenuItems(accountNumber, 'details', accountDetail(accountNumber))

/** The open account's menu. The page frame picks the form that fits the screen. */
const meta = {
  title: 'Pages/Dealer/AccountMenu',
  component: AccountMenu,
  args: { items, form: 'column' },
  decorators: [withRouter()],
} satisfies Meta<typeof AccountMenu>

export default meta
type Story = StoryObj<typeof meta>

/** Beside the page, on wide screens and whenever the main menu is minimized. */
export const Column: Story = {}
/** Under Accounts in the main menu, on smaller laptops. */
export const Nested: Story = {
  args: { form: 'nested' },
  render: (args) => (
    <Box sx={{ width: layout.sideNavWidth, p: 1.5, bgcolor: 'st.rail' }}>
      <AccountMenu {...args} />
    </Box>
  ),
}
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
