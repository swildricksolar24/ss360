import type { Meta, StoryObj } from '@storybook/react-vite'
import type { UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'
import { sampleSiteChat } from '../../mocks/data/chat'
import { accountDetail, accounts } from '../../mocks/data/dealer'
import { detailsFromSite } from '../../mocks/data/projectDetails'
import { utilitiesFor } from '../../mocks/data/utilities'
import { withRouter } from '../../test/withRouter'
import type { Chat, ProjectDetails, Site } from '../../api/types'
import { signeesOf } from '../sites/signees'
import { emptyDraft } from '../chat/message'
import { SiteChatView } from '../chat/SiteChatView'
import { siteToOpen } from './accountSites'
import type { AccountTab } from './accountTabs'
import { AccountView } from './AccountView'
import { ProjectDetailsCards } from './ProjectDetailsCards'
import { SiteCard } from './SiteCard'

const details = accounts.map((a) => accountDetail(a.accountNumber)!)
// The account with the most going on, so its tabs have rows.
const busiest = [...details].sort(
  (a, b) => b.proposals.length + b.notes.length - (a.proposals.length + a.notes.length),
)[0]
const needsFix = details.find((d) => d.orders.some((o) => o.orderStatus === 'Attention Required'))!
const brandNew = details.find((d) => d.proposals.length === 0)!
const severalSites = details.find((d) => d.sites.length > 2)!

/** The cards about a site, as the page shows them once they have loaded. */
const siteCards = (site: Site, siteLabel?: string, answers?: Partial<ProjectDetails>) => {
  const details = { ...detailsFromSite(site), ...answers }
  return (
    <>
      <SiteCard site={site} siteLabel={siteLabel} details={details} />
      <ProjectDetailsCards details={details} signees={signeesOf(busiest)} />
    </>
  )
}

const nothing = async () => {}
function SampleSiteChat({ site }: { site: Site }) {
  const [draft, setDraft] = useState(emptyDraft)
  const chat = { data: sampleSiteChat(site.siteNumber), isPending: false, isLoadingError: false }
  return (
    <SiteChatView
      address={site.address.split(',')[0]}
      chat={chat as UseQueryResult<Chat>}
      outbox={[]}
      draft={draft}
      onDraft={setDraft}
      calls={{
        send: () => {},
        retry: () => {},
        discard: () => {},
        edit: nothing,
        remove: nothing,
        react: nothing,
        markRead: nothing,
      }}
      onSay={() => {}}
    />
  )
}

/**
 * One account, with the live portal's nine tabs (live: /accountSetup/:acct/site/:site/lead). Details
 * starts with where the account stands, then shows what is on file for the site. Every button opens its form,
 * except STF Credit Check, which says it is coming. Sample data is made up.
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
    onAdd: {
      file: async () => {},
      note: async () => {},
      contact: async () => {},
      referral: async () => {},
    },
    takenEmails: [busiest.account.email],
    projectDetails: (site, siteLabel) => siteCards(site, siteLabel),
    chat: (site) => <SampleSiteChat site={site} />,
  },
  decorators: [withRouter(`/accounts/${busiest.account.accountNumber}/details`)],
} satisfies Meta<typeof AccountView>

export default meta
type Story = StoryObj<typeof meta>

export const Details: Story = {}
/** Every question on Project Details answered. */
export const DetailsFilledIn: Story = {
  args: {
    projectDetails: (site, siteLabel) =>
      siteCards(site, siteLabel, {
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
      }),
  },
}
export const Proposals: Story = { args: { tab: 'proposals' } }
export const Orders: Story = { args: { tab: 'orders' } }
/** The site's own conversation with the team. */
export const Chats: Story = { args: { tab: 'chats' } }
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
