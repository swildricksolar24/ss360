import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import type { Proposal, SavedProposal } from '../../api/types'
import { accountDetail, proposals } from '../../mocks/data/dealer'
import { findProposal } from '../../mocks/data/proposalStore'
import { withLeaveRouter } from '../../test/withRouter'
import { SavedProposalView } from './SavedProposalView'

/** The first sample proposal like this, and the account and site it is for. */
function sample(test: (p: Proposal) => boolean, change: Partial<SavedProposal> = {}) {
  const proposal = proposals.find(test)!
  const { account, sites } = accountDetail(proposal.accountNumber)!
  const saved: SavedProposal = {
    ...findProposal(proposal.proposalNumber)!,
    signers: { agreement: account.email, utilityPacket: account.email },
    ...change,
  }
  return { saved, account, site: sites.find((s) => s.siteNumber === proposal.siteNumber)! }
}
const created = sample((p) => p.status === 'Created' && p.type === 'Solar')
const unchanged = async () => created.saved

/**
 * A saved proposal's own page (live: /manageSalesProposal/…/proposal/:id). The card at the top says what to
 * do next. Prices, rates and plans are made up.
 */
const meta = {
  title: 'Pages/Dealer/Account/Saved Proposal',
  component: SavedProposalView,
  parameters: { layout: 'fullscreen' },
  args: {
    ...created,
    actions: {
      saveContent: unchanged,
      generatePlans: unchanged,
      sendPlan: unchanged,
      acceptPlan: unchanged,
      sendDocument: unchanged,
      saveChecklist: unchanged,
      uploadFiles: unchanged,
      submitOrder: unchanged,
      cancel: unchanged,
    },
    onDesignRequest: async () => {},
    onSurveyRequest: async () => {},
  },
  decorators: [withLeaveRouter],
} satisfies Meta<typeof SavedProposalView>

export default meta
type Story = StoryObj<typeof meta>

/** Four plans to compare. */
export const Created: Story = {}
export const Draft: Story = {
  args: {
    saved: { ...created.saved, plans: [], proposal: { ...created.saved.proposal, status: 'Draft' } },
  },
}
export const Sent: Story = { args: sample((p) => p.status === 'Sent') }
/** Documents to send, then the checklist, then the order. */
export const Accepted: Story = {
  args: sample((p) => p.orderStatus === 'Pending Submission' && p.agreement === 'Not Sent'),
}
export const OrderNeedsChanges: Story = { args: sample((p) => p.orderStatus === 'Requires Attention') }
/** With the office, so the checklist can only be read. */
export const OrderSubmitted: Story = { args: sample((p) => p.orderStatus === 'Submitted') }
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
export const Upload: Story = {
  ...Accepted,
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Upload Documents' }))
    await expect(await screen.findByRole('dialog', { name: 'Upload Documents' })).toBeInTheDocument()
  },
}
