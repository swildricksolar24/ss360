import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { supportContacts } from '../../mocks/data/support'
import { SupportContacts } from './SupportContacts'
import { SupportPanel } from './SupportPanel'

/** Every way to get help, from the headset button in the top bar or the profile menu. */
const meta = {
  title: 'Layout/Support/SupportPanel',
  component: SupportPanel,
  args: {
    open: true,
    onClose: fn(),
    onChat: fn(),
    onSendChatLink: async () => {},
    onRemoteSupport: fn(),
    onReportIssue: fn(),
    children: <SupportContacts contacts={supportContacts} onScheduleMeeting={fn()} />,
  },
} satisfies Meta<typeof SupportPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {}
export const LinkNotSent: Story = {
  args: { onSendChatLink: () => Promise.reject(new Error('No connection')) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Text Me the Chat App Link' }))
    await expect(await screen.findByText(/Couldn't send the link/)).toBeInTheDocument()
  },
}
