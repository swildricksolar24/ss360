import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, accounts } from '../../mocks/data/dealer'
import { detailsFromSite } from '../../mocks/data/projectDetails'
import { utilitiesFor } from '../../mocks/data/utilities'
import { withRouter } from '../../test/withRouter'
import { signeesOf } from '../sites/signees'
import { siteToOpen } from './accountSites'
import type { AccountTab } from './accountTabs'
import { AccountView } from './AccountView'
import { ProjectDetailsCards } from './ProjectDetailsCards'

const details = accounts.map((a) => accountDetail(a.accountNumber)!)
// The account with the most going on, so its tabs have rows.
const busiest = [...details].sort(
  (a, b) => b.proposals.length + b.notes.length - (a.proposals.length + a.notes.length),
)[0]
const needsFix = details.find((d) => d.orders.some((o) => o.orderStatus === 'Requires Attention'))!
const brandNew = details.find((d) => d.proposals.length === 0)!
const severalSites = details.find((d) => d.sites.length > 2)!

/**
 * One account, with the live portal's eight tabs (live: /accountSetup/:acct/site/:site/lead). Details
 * starts with where the account stands, then shows what is on file for the site. Design Request, Survey Request, Add Site and Edit details open their forms;
 * the other buttons say their form is coming until it is rebuilt. Sample data is made up.
 */
const meta = {
  title: 'Pages/Dealer/Account',
  component: AccountView,
  args: {
    detail: busiest,
    tab: 'details' as AccountTab,
    siteNumber: siteToOpen(busiest),
    onDesignRequest: async () => {},
    onSurveyRequest: async () => {},
    findUtilities: async ({ state, zip }) => utilitiesFor(state, zip),
    onAddSite: async () => busiest.sites[0],
    projectDetails: (site) => (
      <ProjectDetailsCards details={detailsFromSite(site)} signees={signeesOf(busiest)} />
    ),
  },
  decorators: [withRouter(`/accounts/${busiest.account.accountNumber}/details`)],
} satisfies Meta<typeof AccountView>

export default meta
type Story = StoryObj<typeof meta>

export const Details: Story = {}
/** Every question on Project Details answered. */
export const DetailsFilledIn: Story = {
  args: {
    projectDetails: (site) => (
      <ProjectDetailsCards
        details={{
          ...detailsFromSite(site),
          siteName: 'Main house',
          unit: '4',
          county: 'Maricopa',
          usagePeriod: 'Monthly',
          energyBill: 185,
          usageKwh: 1200,
          desiredOffset: 100,
          demandKw: 8.5,
          utilityAccount: '000-123-4567',
          meterNumber: 'M-000123',
          installType: 'Concrete Tile',
          hasHoa: true,
          hoaCommunity: 'Juniper Flats (sample)',
          installationAgreement: { signeeEmail: busiest.account.email, autoSend: true },
          utilityPacket: { signeeEmail: busiest.account.email, autoSend: false },
        }}
        signees={signeesOf(busiest)}
      />
    ),
  },
}
export const Proposals: Story = { args: { tab: 'proposals' } }
export const Orders: Story = { args: { tab: 'orders' } }
export const Files: Story = { args: { tab: 'files' } }
export const Notes: Story = { args: { tab: 'notes' } }
export const ActivityLog: Story = { args: { tab: 'activity' } }
export const Contacts: Story = { args: { tab: 'contacts' } }
export const Referrals: Story = { args: { tab: 'referrals' } }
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
/** On accounts with several sites, notes and the rest say they cover all of them. */
export const SeveralSitesNotes: Story = {
  args: { detail: severalSites, siteNumber: severalSites.sites[1].siteNumber, tab: 'notes' },
}
export const NothingYet: Story = {
  args: { detail: brandNew, siteNumber: siteToOpen(brandNew), tab: 'orders' },
}
