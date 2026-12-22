import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, accounts } from '../../mocks/data/dealer'
import { utilitiesFor } from '../../mocks/data/utilities'
import { withRouter } from '../../test/withRouter'
import { siteToOpen } from './accountSites'
import { AccountView } from './AccountView'

const details = accounts.map((a) => accountDetail(a.accountNumber)!)
// The account with the most going on, so every section has rows.
const busiest = [...details].sort(
  (a, b) => b.proposals.length + b.notes.length - (a.proposals.length + a.notes.length),
)[0]
const needsFix = details.find((d) => d.orders.some((o) => o.orderStatus === 'Requires Attention'))!
const brandNew = details.find((d) => d.proposals.length === 0)!
const severalSites = details.find((d) => d.sites.length > 2)!

/**
 * One account as Round 12's long page (live: /accountSetup/:acct/site/:site/lead): a section menu,
 * where it stands, then every section in order. Design Request, Survey Request, Add Site and Edit details open their forms;
 * the other buttons say their form is coming until it is rebuilt. Sample data is made up.
 */
const meta = {
  title: 'Pages/Dealer/Account',
  component: AccountView,
  args: {
    detail: busiest,
    section: 'overview',
    siteNumber: siteToOpen(busiest),
    onDesignRequest: async () => {},
    onSurveyRequest: async () => {},
    findUtilities: async ({ state, zip }) => utilitiesFor(state, zip),
    onAddSite: async () => busiest.sites[0],
  },
  decorators: [withRouter(`/accounts/${busiest.account.accountNumber}/overview`)],
} satisfies Meta<typeof AccountView>

export default meta
type Story = StoryObj<typeof meta>

export const Overview: Story = {}
export const OrderNeedsChanges: Story = {
  args: { detail: needsFix, siteNumber: siteToOpen(needsFix) },
}
export const NoProposalsYet: Story = {
  args: { detail: brandNew, siteNumber: siteToOpen(brandNew) },
}
/** Three sites: the page opens on the one whose order was sent back. */
export const SeveralSites: Story = {
  args: { detail: severalSites, siteNumber: siteToOpen(severalSites) },
}
export const SeveralSitesNewLead: Story = {
  args: { detail: severalSites, siteNumber: severalSites.sites[2].siteNumber },
}
export const ScrolledToActivity: Story = { args: { section: 'activity' } }
