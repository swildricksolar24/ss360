import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen } from 'storybook/test'
import { accounts } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { EditAccountDialog } from './EditAccountDialog'

const referred = accounts.find((a) => a.source === 'Referral') ?? accounts[0]

/**
 * Edit Account, from the edit button beside the account's name: everything Add Account asked about the
 * customer, filled in as it is now.
 */
const meta = {
  title: 'Pages/Dealer/Accounts/Edit Account',
  component: EditAccountDialog,
  args: {
    account: referred,
    accounts,
    reps: ['Casey Morgan', 'Jordan Avery', 'Morgan Ellis'],
    me: 'Dana Dealer',
    onSubmit: async () => {},
    onClose: () => {},
  },
  decorators: [withRouter('/accounts')],
} satisfies Meta<typeof EditAccountDialog>

export default meta
type Story = StoryObj<typeof meta>

/** A referred customer: the source and who referred them are filled in. */
export const Referred: Story = {
  play: async () => {
    await expect(await screen.findByRole('textbox', { name: /^Legal Name/ })).toHaveValue(referred.name)
  },
}

/** A business account, with its company and title. */
export const Business: Story = {
  args: { account: accounts.find((a) => a.company !== null) ?? accounts[0] },
}
