import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, accounts } from '../../mocks/data/dealer'
import { areaChoices, detailsFromSite } from '../../mocks/data/projectDetails'
import { utilitiesFor } from '../../mocks/data/utilities'
import { designRequestsOf } from '../../mocks/data/designRequests'
import { withLeaveRouter } from '../../test/withRouter'
import type { ProjectDetails, Site } from '../../api/types'
import { ProjectDetailsForm } from '../sites/ProjectDetailsForm'
import { signeesOf } from '../sites/signees'
import { siteToOpen } from './accountSites'
import type { AccountTab } from './accountTabs'
import { AccountView } from './AccountView'

const details = accounts.map((a) => accountDetail(a.accountNumber)!)
// The account with the most going on, so its tabs have rows.
const busiest = [...details].sort(
  (a, b) => b.proposals.length + b.notes.length - (a.proposals.length + a.notes.length),
)[0]
const needsFix = details.find((d) => d.orders.some((o) => o.orderStatus === 'Attention Required'))!
const brandNew = details.find((d) => d.proposals.length === 0)!
const requested = details.find((d) => designRequestsOf(d.sites).length)!
const withRequests = { ...requested, designRequests: designRequestsOf(requested.sites) }
const severalSites = details.find((d) => d.sites.length > 2)!

/** The Details cards about a site, open to edit, as the page shows them once they have loaded. */
const siteCards = (site: Site, answers?: Partial<ProjectDetails>) => (
  <ProjectDetailsForm
    key={site.siteNumber}
    details={{ ...detailsFromSite(site), ...answers }}
    signees={signeesOf(busiest)}
    findUtilities={async ({ state, zip }) => utilitiesFor(state, zip)}
    findAreaChoices={async ({ state, city }) => areaChoices(state, city)}
    onSave={async () => {}}
  />
)

/**
 * One account on one scrolling page (live: nine tabs, /accountSetup/:acct/site/:site/lead): the site's
 * Details cards, always open to edit, then its tables and the account's. The tab stories start the page
 * at that table. Every button and More item opens its form, except STF Credit Check, which says it is coming. Sample
 * data is made up.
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
    onUpdateAccount: async () => {},
    ahj: 'City of Tempe (sample)',
    onAdd: {
      file: async () => {},
      note: async () => {},
      contact: async () => {},
      referral: async () => {},
    },
    takenEmails: [busiest.account.email],
    projectDetails: (site) => siteCards(site),
  },
  // The Details cards ask before leaving with unsaved edits.
  decorators: [withLeaveRouter],
} satisfies Meta<typeof AccountView>

export default meta
type Story = StoryObj<typeof meta>

export const Details: Story = {}
/** Every question on Project Details answered. */
export const DetailsFilledIn: Story = {
  args: {
    projectDetails: (site) =>
      siteCards(site, {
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
        installationAgreement: { signeeEmails: [busiest.account.email], autoSend: true },
        utilityPacket: { signeeEmails: [busiest.account.email], autoSend: false },
      }),
  },
}
export const Proposals: Story = { args: { tab: 'proposals' } }
export const DesignRequests: Story = {
  args: { tab: 'design-requests', detail: withRequests, siteNumber: siteToOpen(withRequests) },
}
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
/** Order Processor Admin: Site Survey Complete, and no Design Studio or Design Request. */
export const ForTheOffice: Story = { args: { onSurveyComplete: async () => {} } }
/** DRM: none of those, and Add Site is off. */
export const ForTheDrm: Story = { args: { forDrm: true } }
