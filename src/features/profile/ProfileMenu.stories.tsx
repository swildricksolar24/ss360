import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { withRouter } from '../../test/withRouter'
import { ProfileMenu } from './ProfileMenu'

const dealer = { role: 'Dealer', dealerId: 'D1001' } as const

/** The signed-in person's menu: a card in the left menu, or a picture in the top bar on phones. */
const meta = {
  title: 'Layout/ProfileMenu',
  component: ProfileMenu,
  args: {
    user: { ...dealer, name: 'Dana Dealer', email: 'dana.dealer@example.com' },
    onSupport: fn(),
    onChat: fn(),
  },
  decorators: [withRouter('/dashboard')],
} satisfies Meta<typeof ProfileMenu>

export default meta
type Story = StoryObj<typeof meta>

const open: Story['play'] = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Your profile' }))
  await expect(await screen.findByRole('menuitem', { name: 'Sign Out' })).toBeInTheDocument()
}

export const Closed: Story = {}
export const Open: Story = { play: open }
/** In the left menu, where it also sets how that menu shows. */
export const Card: Story = { args: { form: 'card' }, play: open }
/** Someone who signed in with an email that has no name. */
export const EmailOnly: Story = { args: { user: { ...dealer, email: 'dealer@example.com' } }, play: open }
