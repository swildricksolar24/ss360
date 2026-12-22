import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { AddAccountDialog } from './AddAccountDialog'

/** Dashboard or Accounts → Add Account. */
const meta = {
  title: 'Pages/Dealer/Accounts/Add Account',
  component: AddAccountDialog,
  args: {
    knownNames: ['Avery Sample', 'Blake Sample'],
    onSubmit: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof AddAccountDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const MissingAnswers: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add Site' }))
    await expect(await screen.findByText("Enter the customer's full legal name")).toBeInTheDocument()
  },
}
/** CC and BCC, a second phone, a referral and a business: everything the form can ask. */
export const EveryField: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add CC or BCC' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add another phone' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'This is a business account' }))
    await userEvent.click(screen.getByRole('combobox', { name: /^Source/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Referral' }))
    await expect(await screen.findByRole('combobox', { name: /^Referred By/ })).toBeInTheDocument()
  },
}
