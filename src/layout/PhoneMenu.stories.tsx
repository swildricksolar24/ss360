import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { withRouter } from '../test/withRouter'
import { PhoneMenu } from './PhoneMenu'

/** The ☰ button on phones and small tablets, and the menu it opens. */
const meta = {
  title: 'Layout/PhoneMenu',
  component: PhoneMenu,
  decorators: [withRouter('/dashboard')],
} satisfies Meta<typeof PhoneMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}
export const Open: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Open menu' }))
    await expect(await screen.findByRole('dialog', { name: 'Menu' })).toBeInTheDocument()
  },
}
