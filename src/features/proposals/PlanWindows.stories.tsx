import type { Meta, StoryObj } from '@storybook/react-vite'
import type { CreditCheck } from '../../api/types'
import { accountDetail, proposals } from '../../mocks/data/dealer'
import { findProposal } from '../../mocks/data/proposalStore'
import { withLeaveRouter } from '../../test/withRouter'
import {
  AcceptPlanDialog,
  CancelProposalDialog,
  CreditCheckDialog,
  CreditOverviewDialog,
} from './PlanWindows'

const proposal = proposals.find((p) => p.status === 'Created' && p.type === 'Solar')!
const { account } = accountDetail(proposal.accountNumber)!
const saved = {
  ...findProposal(proposal.proposalNumber)!,
  signers: { agreement: account.email, utilityPacket: account.email },
  acceptedForSite: [],
}
const plan = saved.plans[0]
const credit: CreditCheck = {
  company: plan.company,
  status: 'Approved',
  limit: 45000,
  expiresOn: '2027-03-15T17:00:00Z',
  updatedOn: '2026-12-15T17:00:00Z',
}
const done = async () => {}
const close = () => {}

/** What the rest of a plan's Actions ask before they do anything. */
const meta = {
  title: 'Pages/Dealer/Account/Plan Windows',
  decorators: [withLeaveRouter],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Accept: Story = {
  render: () => <AcceptPlanDialog saved={saved} plan={plan} onAccept={done} onClose={close} />,
}
/** A site has one accepted proposal, so accepting another cancels the first. */
export const AcceptAnother: Story = {
  render: () => (
    <AcceptPlanDialog
      saved={{ ...saved, acceptedForSite: ['107-0007-01-02'] }}
      plan={plan}
      onAccept={done}
      onClose={close}
    />
  ),
}
export const Cancel: Story = {
  render: () => <CancelProposalDialog proposal={proposal} onCancel={done} onClose={close} />,
}
export const CreditCheckFirst: Story = {
  render: () => (
    <CreditCheckDialog plan={plan} account={account} credit={null} onSend={done} onClose={close} />
  ),
}
export const CreditCheckAgain: Story = {
  render: () => (
    <CreditCheckDialog plan={plan} account={account} credit={credit} onSend={done} onClose={close} />
  ),
}
export const CreditOverview: Story = {
  render: () => <CreditOverviewDialog title="Credit Overview" credit={credit} onClose={close} />,
}
