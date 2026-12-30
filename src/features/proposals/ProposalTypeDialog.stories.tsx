import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { ProposalTypeDialog } from './ProposalTypeDialog'

/** The first step of Add Proposal: what kind it is. One click picks it. */
const meta = {
  title: 'Pages/Dealer/Account/Proposal Type',
  component: ProposalTypeDialog,
  args: { description: 'Pat Sample · 410 Palo Verde Ln, Mesa, AZ 85201', onPick: fn(), onClose: fn() },
} satisfies Meta<typeof ProposalTypeDialog>

export default meta
type Story = StoryObj<typeof meta>

export const AddProposal: Story = {
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add-On' }))
    await expect(args.onPick).toHaveBeenCalledWith('addOn')
  },
}
/** From the form, with the type it has now marked. */
export const ChangeType: Story = {
  args: { title: 'Change Type', description: undefined, current: 'solar' },
}
