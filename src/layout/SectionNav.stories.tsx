import Add from '@mui/icons-material/Add'
import PersonOutlineOutlined from '@mui/icons-material/PersonOutlineOutlined'
import Box from '@mui/material/Box'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { accountMenuItems } from '../features/accounts/useAccountMenu'
import { accountDetail, orders } from '../mocks/data/dealer'
import { withRouter } from '../test/withRouter'
import { SectionNav, type SectionMenu } from './SectionNav'

const { accountNumber } = orders.find((o) => o.orderStatus === 'Attention Required')!
const detail = accountDetail(accountNumber)!
const menu: SectionMenu = {
  label: 'Account',
  title: detail.account.name,
  subtitle: `Account ${accountNumber}`,
  icon: PersonOutlineOutlined,
  back: { label: 'All Accounts', to: '/accounts' },
  groups: [{ heading: 'This site', items: accountMenuItems(accountNumber, 'details', detail) }],
  action: { label: 'Add Proposal', icon: Add, to: '/accounts' },
}

/** The second menu, for an open account or Settings. */
const meta = {
  title: 'Layout/SectionNav',
  component: SectionNav,
  args: { menu, onToggle: fn() },
  decorators: [
    (Story) => (
      <Box sx={{ display: 'flex', height: 640 }}>
        <Story />
      </Box>
    ),
    withRouter(),
  ],
} satisfies Meta<typeof SectionNav>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {}
/** Each shows its name on hover or focus. Only what needs attention keeps its count. */
export const Icons: Story = { args: { folded: true } }
/** In the phone's menu. */
export const List: Story = {
  args: { form: 'list' },
  decorators: [
    (Story) => (
      <Box sx={{ width: 343 }}>
        <Story />
      </Box>
    ),
  ],
}
/** The names show before the counts have loaded, and nothing can be added yet. */
export const Loading: Story = {
  args: {
    menu: {
      ...menu,
      title: accountNumber,
      groups: [{ items: accountMenuItems(accountNumber, 'details') }],
      action: { label: 'Add Proposal', icon: Add },
    },
  },
}
