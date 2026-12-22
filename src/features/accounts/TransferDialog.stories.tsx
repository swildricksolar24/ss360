import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { accounts, users } from '../../mocks/data/dealer'
import { TransferDialog } from './TransferDialog'

/** Moves the checked accounts to another user. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Accounts/Transfer',
  component: TransferDialog,
  args: {
    accounts: accounts.slice(0, 2),
    users: { data: users, isError: false, refetch: () => {} },
    onConfirm: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof TransferDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const NobodyPicked: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Transfer' }))
    await expect(await screen.findByText('Please select a user')).toBeInTheDocument()
  },
}
export const SavingFailed: Story = {
  args: { onConfirm: () => Promise.reject(new Error('offline')) },
  play: async () => {
    await userEvent.click(await screen.findByRole('radio', { name: /Sam Whitaker/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Transfer' }))
    await expect(await screen.findByText(/Couldn't transfer/)).toBeInTheDocument()
  },
}
export const UsersFailedToLoad: Story = {
  args: { users: { isError: true, refetch: () => {} } },
}
