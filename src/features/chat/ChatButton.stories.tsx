import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { ChatButton } from './ChatButton'

/** The top bar's chat button. Phones have Chat in the profile menu instead. */
const meta = {
  title: 'Layout/Chat/ChatButton',
  component: ChatButton,
  args: { unread: 0, open: false, onClick: fn() },
} satisfies Meta<typeof ChatButton>

export default meta
type Story = StoryObj<typeof meta>

export const NothingNew: Story = {}
export const Unread: Story = { args: { unread: 2 } }
export const Open: Story = { args: { open: true } }
