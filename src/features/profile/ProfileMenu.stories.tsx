import Box from '@mui/material/Box'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { layout } from '../../theme'
import { withRouter } from '../../test/withRouter'
import { ProfileMenu } from './ProfileMenu'

const dealer = { role: 'Dealer', dealerId: 'D1001' } as const

/** The signed-in person's card at the top of the left menu, and the menu it opens. */
const meta = {
  title: 'Layout/ProfileMenu',
  component: ProfileMenu,
  args: {
    user: { ...dealer, name: 'Dana Dealer', email: 'dana.dealer@example.com' },
    onSupport: fn(),
  },
  decorators: [
    withRouter('/dashboard'),
    // As wide as the open left menu, inside its padding.
    (Story) => (
      <Box sx={{ width: layout.sideNavWidth, p: 1.5, bgcolor: 'st.rail' }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof ProfileMenu>

export default meta
type Story = StoryObj<typeof meta>

const open: Story['play'] = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Your profile' }))
  await expect(await screen.findByRole('menuitem', { name: 'Sign Out' })).toBeInTheDocument()
}

export const Closed: Story = {}
export const Open: Story = { play: open }
/** Someone who signed in with an email that has no name. */
export const EmailOnly: Story = { args: { user: { ...dealer, email: 'dealer@example.com' } }, play: open }
/** The office's long role name is cut short on the card. */
export const LongRole: Story = {
  args: {
    user: {
      role: 'Order Processor Admin',
      dealerId: null,
      name: 'Olive Porter',
      email: 'olive.porter@example.com',
    },
  },
}
/** The left menu folded to icons: just the picture. */
export const Folded: Story = { args: { collapsed: true } }
