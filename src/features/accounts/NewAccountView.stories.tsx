import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { accounts } from '../../mocks/data/dealer'
import { utilitiesFor } from '../../mocks/data/utilities'
import { withLeaveRouter } from '../../test/withRouter'
import { NewAccountView } from './NewAccountView'

/**
 * Add Account (live: the Add New Account window, then Add New Site). Three steps: the customer and how
 * they came in, their first site or "Later", and a review with an Edit link per step.
 */
const meta = {
  title: 'Pages/Dealer/Accounts/Add Account',
  component: NewAccountView,
  parameters: { layout: 'fullscreen' },
  args: {
    accounts,
    reps: ['Casey Morgan', 'Jordan Avery', 'Morgan Ellis'],
    me: 'Dana Dealer',
    findUtilities: async ({ state, zip }) => utilitiesFor(state, zip),
    onCreate: async () => ({ account: accounts[0], site: null }),
    backTo: '/',
  },
  decorators: [withLeaveRouter],
} satisfies Meta<typeof NewAccountView>

export default meta
type Story = StoryObj<typeof meta>

export const Customer: Story = {}

/** Next with nothing typed marks what is missing and stays on the step. */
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

/** The review, with the site left for later. */
export const Review: Story = {
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: /^Legal Name/ }), 'Pat Sample')
    await userEvent.type(screen.getByRole('textbox', { name: /^Email/ }), 'pat.sample@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(await screen.findByRole('radio', { name: /^Later/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await expect(await screen.findByText('Added later, from the account page.')).toBeInTheDocument()
  },
}
