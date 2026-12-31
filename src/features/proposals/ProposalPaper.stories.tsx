import type { Meta, StoryObj } from '@storybook/react-vite'
import { proposals } from '../../mocks/data/dealer'
import { findProposal } from '../../mocks/data/proposalStore'
import { customerProposal } from '../../mocks/handlers/proposals'
import type { Proposal } from '../../api/types'
import { color } from '../../theme'
import { proposalParts } from '../settings/proposalParts'
import { PaperDialog } from './PaperDialog'
import { ProposalPaper } from './ProposalPaper'
import { DocumentPaper } from './DocumentPreview'

const sample = (type: Proposal['type'], letter = 'A') => {
  const { proposalNumber } = proposals.find((p) => p.type === type && p.status === 'Created')!
  return customerProposal(findProposal(proposalNumber)!, letter)!
}
const solar = sample('Solar')

/**
 * What the customer gets: opened from a shared link on a page of its own, and shown in the View window.
 * It stays white in dark mode, and never has the commission.
 */
const meta = {
  title: 'Pages/Customer/Proposal',
  component: ProposalPaper,
  parameters: { layout: 'fullscreen' },
  args: { proposal: solar, ownPage: true },
} satisfies Meta<typeof ProposalPaper>

export default meta
type Story = StoryObj<typeof meta>

export const Loan: Story = {}
/** Paid in full, so there's no loan and no monthly payment. */
export const Purchase: Story = { args: { proposal: sample('Solar', 'D') } }
export const AddOn: Story = { args: { proposal: sample('Add On') } }
/** Every optional part under Proposal Information is on. */
export const EveryPart: Story = {
  args: { proposal: { ...solar, show: proposalParts.map(({ id }) => id) } },
}
/** Settings → Proposals: the dealer's colors. Words on them turn dark where the color is light. */
export const DealerColors: Story = {
  args: {
    proposal: {
      ...solar,
      look: { ...solar.look, primaryColor: color.brand.orange, secondaryColor: color.brand.green },
    },
  },
}
export const InAWindow: Story = {
  render: ({ proposal }) => (
    <PaperDialog title="Plan A Proposal" detail="Credit Human 10-year" ready onClose={() => {}}>
      <ProposalPaper proposal={proposal} />
    </PaperDialog>
  ),
}
export const InstallationAgreement: Story = {
  render: ({ proposal }) => (
    <PaperDialog title="Installation Agreement" detail="Goes to the customer" ready onClose={() => {}}>
      <DocumentPaper document="agreement" proposal={proposal} />
    </PaperDialog>
  ),
}
export const UtilityPacket: Story = {
  render: ({ proposal }) => (
    <PaperDialog title="Utility Packet" detail="Goes to the customer" ready onClose={() => {}}>
      <DocumentPaper document="utilityPacket" proposal={proposal} />
    </PaperDialog>
  ),
}
