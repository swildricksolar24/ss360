import Button from '@mui/material/Button'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { accounts, users } from '../../mocks/data/dealer'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { AccountsView } from './AccountsView'

/** Accounts list (live: /manageAccounts). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Accounts',
  component: AccountsView,
  args: {
    accounts,
    users: { data: users, isError: false, refetch: () => {} },
    actions: <Button variant="contained">Add Account</Button>,
    onSetStatus: async () => {},
    onTransfer: async () => {},
  },
  decorators: [withRouter('/accounts')],
} satisfies Meta<typeof AccountsView>

export default meta
export const Default: StoryObj<typeof meta> = {}
/** Order Processor Admin: every dealer's accounts, with a menu on each row. */
export const ForTheOffice: StoryObj<typeof meta> = { args: { accounts: every.accounts, forOffice: true } }
/** DRM: the same, with Activate and Deactivate switched off. */
export const ForTheDrm: StoryObj<typeof meta> = {
  args: { accounts: every.accounts, forOffice: true, canSetStatus: false },
}
