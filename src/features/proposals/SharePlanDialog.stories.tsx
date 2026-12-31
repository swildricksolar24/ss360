import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { accountDetail, proposals } from '../../mocks/data/dealer'
import { findProposal } from '../../mocks/data/proposalStore'
import { SharePlanDialog } from './SharePlanDialog'

const proposal = proposals.find((p) => p.status === 'Created' && p.type === 'Solar')!
const { account } = accountDetail(proposal.accountNumber)!
const phone = { type: 'Cell', number: '(480) 555-0110', smsOptIn: true, primary: true } as const

/** Email and text each have a card with its own switch. The button says which of them goes out. */
const meta = {
  title: 'Pages/Dealer/Account/Share Plan Window',
  component: SharePlanDialog,
  args: {
    plan: findProposal(proposal.proposalNumber)!.plans[0],
    proposalNumber: proposal.proposalNumber,
    account: { ...account, cc: [], bcc: [], phones: [phone] },
    consultant: 'Riley Chen',
    company: 'Sample Solar Co.',
    contactEmails: ['sam.sample@example.com'],
    onShare: (): Promise<unknown> => Promise.resolve(),
    onClose: fn(),
  },
} satisfies Meta<typeof SharePlanDialog>

export default meta
type Story = StoryObj<typeof meta>

export const EmailAndText: Story = {}
/** Only numbers with SMS Opt-In can be ticked. */
export const SeveralNumbers: Story = {
  args: {
    account: {
      ...account,
      cc: ['sam.sample@example.com'],
      phones: [
        phone,
        { type: 'Work', number: '(480) 555-0111', smsOptIn: true, primary: false },
        { type: 'Home', number: '(480) 555-0112', smsOptIn: false, primary: false },
      ],
    },
  },
}
/** Without SMS Opt-In, text stays off and says why. */
export const NoOptIn: Story = {
  args: { account: { ...account, phones: [{ ...phone, smsOptIn: false }] } },
}
export const TextOnly: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('switch', { name: 'Send Email' }))
    await expect(screen.getByRole('button', { name: 'Send Text' })).toBeInTheDocument()
  },
}
export const Failed: Story = {
  args: { onShare: () => Promise.reject(new Error('offline')) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Send Email and Text' }))
    await expect(await screen.findByText(/Couldn't share the plan/)).toBeInTheDocument()
  },
}
