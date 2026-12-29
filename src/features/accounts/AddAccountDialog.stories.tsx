import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { accounts } from '../../mocks/data/dealer'
import { utilitiesFor } from '../../mocks/data/utilities'
import { withRouter } from '../../test/withRouter'
import { AddAccountDialog } from './AddAccountDialog'

/**
 * Add Account (live: the Add New Account window, then Add New Site). Two steps in one window: the
 * customer, then the property, which is optional. Only the name and email are required; a property
 * that's started needs its address. Create Account works from either step.
 */
const meta = {
  title: 'Pages/Dealer/Accounts/Add Account',
  component: AddAccountDialog,
  args: {
    accounts,
    reps: ['Casey Morgan', 'Jordan Avery', 'Morgan Ellis'],
    me: 'Dana Dealer',
    findUtilities: async ({ state, zip }) => utilitiesFor(state, zip),
    onCreate: async () => {},
    onClose: () => {},
  },
  decorators: [withRouter('/accounts')],
} satisfies Meta<typeof AddAccountDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Customer: Story = {}

/** Next with nothing typed marks what is missing. */
export const Missing: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Next' }))
    await expect(await screen.findByText("Enter the customer's full legal name")).toBeInTheDocument()
  },
}

/** An email already on an account. */
export const AlreadyACustomer: Story = {
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: /^Email/ }), accounts[0].email)
    await expect(await screen.findByRole('alert')).toHaveTextContent(accounts[0].name)
  },
}

/** The second step, optional: the property (type, address, map), then utility info. */
export const Property: Story = {
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: /^Legal Name/ }), 'Pat Sample')
    await userEvent.type(screen.getByRole('textbox', { name: /^Email/ }), 'pat.sample@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await expect(await screen.findByRole('tab', { name: 'Property (Optional)' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  },
}

/** A bill typed in with no address: keep the property by adding the address, or clear it. */
export const PropertyWithoutAddress: Story = {
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: /^Legal Name/ }), 'Pat Sample')
    await userEvent.type(screen.getByRole('textbox', { name: /^Email/ }), 'pat.sample@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.type(await screen.findByRole('textbox', { name: /^Energy Bill/ }), '185')
    await userEvent.click(screen.getByRole('button', { name: 'Create Account' }))
    await expect(await screen.findByText(/^Add the address to keep this property/)).toBeInTheDocument()
  },
}
