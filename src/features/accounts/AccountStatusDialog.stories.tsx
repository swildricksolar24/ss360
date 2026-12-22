import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { accounts } from '../../mocks/data/dealer'
import { AccountStatusDialog } from './AccountStatusDialog'

const active = accounts.filter((a) => a.status === 'Active')
const inactive = accounts.filter((a) => a.status === 'Inactive')

/** Asks before activating or deactivating the checked accounts. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Accounts/Activate or deactivate',
  component: AccountStatusDialog,
  args: {
    accounts: active.slice(0, 2),
    status: 'Inactive',
    onConfirm: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof AccountStatusDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Deactivate: Story = {}
export const Activate: Story = { args: { accounts: inactive.slice(0, 1), status: 'Active' } }
export const SomeAlreadyInactive: Story = {
  args: { accounts: [...active.slice(0, 8), ...inactive.slice(0, 2)] },
}
export const SavingFailed: Story = {
  args: { onConfirm: () => Promise.reject(new Error('offline')) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Deactivate' }))
    await expect(await screen.findByText(/Couldn't deactivate/)).toBeInTheDocument()
  },
}
