import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { supportContacts } from '../../mocks/data/support'
import { RemoteSupportDialog } from './RemoteSupportDialog'

/** Ways to let the support team see your screen. */
const meta = {
  title: 'Layout/Support/RemoteSupportDialog',
  component: RemoteSupportDialog,
  args: { open: true, contact: supportContacts[0], onRequest: async () => {}, onClose: fn() },
} satisfies Meta<typeof RemoteSupportDialog>

export default meta
type Story = StoryObj<typeof meta>

const request = async () => userEvent.click(await screen.findByRole('button', { name: 'Request a Call' }))

export const Choices: Story = {}
export const Requested: Story = {
  play: async () => {
    await request()
    await expect(await screen.findByRole('dialog', { name: 'We got your request' })).toBeInTheDocument()
  },
}
export const NotSent: Story = {
  args: { onRequest: () => Promise.reject(new Error('No connection')) },
  play: async () => {
    await request()
    await expect(await screen.findByText(/Couldn't send your request/)).toBeInTheDocument()
  },
}
