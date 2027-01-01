import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import type { Proposal, SavedProposal } from '../../api/types'
import { accountDetail, proposals } from '../../mocks/data/dealer'
import { detailsFromSite } from '../../mocks/data/projectDetails'
import { proposalCatalog } from '../../mocks/data/proposalCatalog'
import { findProposal } from '../../mocks/data/proposalStore'
import { dealerInfo, standardSystemSettings, systemChoices, systemSettings } from '../../mocks/data/settings'
import { InsideAccount } from '../../test/InsideAccount'
import { savedSample } from '../../test/savedSample'
import { withLeaveRouter } from '../../test/withRouter'
import { SavedProposalView } from './SavedProposalView'

/** The first sample proposal like this, and the account and site it is for. */
function sample(test: (p: Proposal) => boolean, change: Partial<SavedProposal> = {}) {
  const proposal = proposals.find(test)!
  const { account, sites } = accountDetail(proposal.accountNumber)!
  const saved: SavedProposal = {
    ...savedSample(findProposal(proposal.proposalNumber)!),
    ...change,
  }
  return { saved, account, site: sites.find((s) => s.siteNumber === proposal.siteNumber)! }
}
const created = sample((p) => p.status === 'Created' && p.type === 'Solar')
const unchanged = async () => created.saved
const setup = {
  catalog: proposalCatalog,
  system: { saved: systemSettings, standard: standardSystemSettings, choices: systemChoices },
  dealer: dealerInfo,
  details: detailsFromSite(created.site),
}

/**
 * A saved proposal, on a page of its own (live: /manageSalesProposal/…/proposal/:id). The card at the top says what to
 * do next. Prices, rates and plans are made up.
 */
const meta = {
  title: 'Pages/Dealer/Account/Saved Proposal',
  component: SavedProposalView,
  parameters: { layout: 'fullscreen' },
  args: {
    ...created,
    repPhone: '(602) 555-0100',
    setup,
    actions: {
      saveContent: unchanged,
      generatePlans: unchanged,
      changePlan: unchanged,
      removePlan: unchanged,
      restorePlan: unchanged,
      hidePlans: unchanged,
      showPlans: unchanged,
      sharePlan: unchanged,
      acceptPlan: unchanged,
      checkCredit: unchanged,
      sendDocument: unchanged,
      addFiles: unchanged,
      linkFiles: unchanged,
      addOrderNote: unchanged,
      saveOrderNote: unchanged,
      setFixed: unchanged,
      submitOrder: unchanged,
      completeDesign: unchanged,
      cancel: unchanged,
    },
  },
  decorators: [withLeaveRouter],
} satisfies Meta<typeof SavedProposalView>

export default meta
type Story = StoryObj<typeof meta>

/** The same order still to submit, as it shows inside its account, under Orders. */
export const OrderToSubmit: Story = {
  args: { ...sample((p) => p.orderStatus === 'Pending Submission'), asOrder: true },
}
/** The order inside its account, under the account's own card. */
export const InsideItsAccount: Story = {
  ...OrderToSubmit,
  render: (args) => (
    <InsideAccount {...args.saved.proposal} tab="orders">
      <SavedProposalView {...args} />
    </InsideAccount>
  ),
}
/** Four plans to compare. */
export const Created: Story = {}
export const Draft: Story = {
  args: {
    saved: { ...created.saved, plans: [], proposal: { ...created.saved.proposal, status: 'Draft' } },
  },
}
export const Sent: Story = { args: sample((p) => p.status === 'Sent') }
/** What was accepted, and the four steps to the order. */
export const Accepted: Story = {
  args: sample((p) => p.orderStatus === 'Pending Submission' && p.agreement === 'Not Sent'),
}
/** Back to every plan, with the steps under them. */
export const AcceptedWithAllPlans: Story = {
  ...Accepted,
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Show All Plans' }))
    await expect(await screen.findByRole('table', { name: 'Plans' })).toBeInTheDocument()
  },
}
export const OrderNeedsChanges: Story = { args: sample((p) => p.orderStatus === 'Attention Required') }
/** With the office, so the steps can only be read. */
export const OrderSubmitted: Story = { args: sample((p) => p.orderStatus === 'Under Review') }
export const Canceled: Story = { args: sample((p) => p.status === 'Canceled') }
export const AcceptFailed: Story = {
  args: { actions: { ...meta.args.actions, acceptPlan: () => Promise.reject(new Error('offline')) } },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Plan A' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Accept Proposal' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Accept' }))
    await expect(await screen.findByText(/Couldn't accept the plan/)).toBeInTheDocument()
  },
}
/** The fields are always open. The green bar shows once something is changed. */
export const Changed: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('checkbox', { name: 'STF Buyout' }))
    await expect(await screen.findByRole('button', { name: 'Save Changes' })).toBeInTheDocument()
  },
}
/** Another plan type or name is picked right in the plan's column. */
export const ChangingAPlan: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('combobox', { name: 'Plan Type for Plan B' }))
    await expect(await screen.findByRole('option', { name: 'EnFin' })).toBeInTheDocument()
  },
}
/** Removed plans keep their place, and come back as they were, in order. */
export const PlansRemoved: Story = {
  args: {
    saved: {
      ...created.saved,
      plans: created.saved.plans.filter(({ letter }) => letter === 'A' || letter === 'B'),
      removedPlans: created.saved.plans.filter(({ letter }) => letter === 'C' || letter === 'D'),
    },
  },
}
export const AddingFiles: Story = {
  ...Accepted,
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add Files' }))
    await expect(await screen.findByRole('dialog', { name: 'Add Files' })).toBeInTheDocument()
  },
}

/** Turns the new layout on for one story, and back off after it. */
const newLayout = () => {
  localStorage.setItem('ss360.proposalLayout', 'workspace')
  return () => localStorage.removeItem('ss360.proposalLayout')
}
/**
 * The new layout (Figma "Creating Proposal - 2.0"): the map and a tile per part beside the system and
 * its cost, with the plans and the order on their own tabs. New Layout in the Account drop-down goes back.
 */
export const NewLayout: Story = { beforeEach: newLayout }
/** The new layout on its Plans tab. */
export const NewLayoutPlans: Story = {
  beforeEach: newLayout,
  play: async () => {
    await userEvent.click(await screen.findByRole('tab', { name: /^Plans/ }))
    await expect(await screen.findByRole('region', { name: 'Plans' })).toBeInTheDocument()
  },
}
/** An accepted proposal opens on its Order tab. */
export const NewLayoutOrder: Story = {
  ...Accepted,
  beforeEach: newLayout,
}
