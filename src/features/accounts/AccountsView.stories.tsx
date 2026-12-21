import type { Meta, StoryObj } from '@storybook/react-vite'
import { accounts } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { AccountsView } from './AccountsView'

/** Accounts list (live: /manageAccounts). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Accounts',
  component: AccountsView,
  args: { accounts: accounts },
  decorators: [withRouter('/accounts')],
} satisfies Meta<typeof AccountsView>

export default meta
export const Default: StoryObj<typeof meta> = {}
