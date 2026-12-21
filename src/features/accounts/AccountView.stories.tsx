import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, accounts } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { AccountView } from './AccountView'

const details = accounts.map((a) => accountDetail(a.accountNumber)!)
// The account with the most going on, so every section has rows.
const busiest = [...details].sort(
  (a, b) => b.proposals.length + b.notes.length - (a.proposals.length + a.notes.length),
)[0]
const needsFix = details.find((d) => d.orders.some((o) => o.orderStatus === 'Requires Attention'))
const brandNew = details.find((d) => d.proposals.length === 0)

/**
 * One account as Round 12's long page (live: /accountSetup/:acct/site/:site/lead): a section menu,
 * where it stands, then every section in order. Buttons say their form is coming until it is
 * rebuilt. Sample data is made up.
 */
const meta = {
  title: 'Pages/Dealer/Account',
  component: AccountView,
  args: { detail: busiest, section: 'overview' },
  decorators: [withRouter(`/accounts/${busiest.account.accountNumber}/overview`)],
} satisfies Meta<typeof AccountView>

export default meta
type Story = StoryObj<typeof meta>

export const Overview: Story = {}
export const OrderNeedsChanges: Story = needsFix ? { args: { detail: needsFix } } : {}
export const NoProposalsYet: Story = brandNew ? { args: { detail: brandNew } } : {}
export const ScrolledToActivity: Story = { args: { section: 'activity' } }
