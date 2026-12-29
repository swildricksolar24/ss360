import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, accounts } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { ContactWindow, ReferralWindow } from './PersonWindows'

const { contacts, referrals, account } = accountDetail(accounts[0].accountNumber)!
const actions = { change: async () => {}, remove: async () => {} }

/**
 * A contact or referral from the account page's tables, in a window ready to change, with a way to
 * their own account when they have one. Sample data is made up.
 */
const meta = {
  title: 'Pages/Dealer/Account/Contact and referral',
  component: ContactWindow,
  args: { record: contacts[0], accountNumber: account.accountNumber, onClose: () => {}, actions },
  decorators: [withRouter('/accounts')],
} satisfies Meta<typeof ContactWindow>

export default meta
type Story = StoryObj<typeof meta>

export const Contact: Story = {}
/** Without actions, as a DRM sees it: nothing to change or delete. */
export const ReadOnly: Story = { args: { actions: undefined } }
export const Referral: Story = {
  render: () => (
    <ReferralWindow
      record={referrals[0]}
      accountNumber={account.accountNumber}
      onClose={() => {}}
      actions={actions}
    />
  ),
}
