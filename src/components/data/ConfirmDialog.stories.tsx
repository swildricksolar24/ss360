import Typography from '@mui/material/Typography'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { ConfirmDialog } from './ConfirmDialog'

/** Asks before something that matters. */
const meta = {
  title: 'Data/ConfirmDialog',
  component: ConfirmDialog,
  args: {
    title: 'Cancel this proposal?',
    children: <Typography>It stays on the account but can't be used again.</Typography>,
    confirmLabel: 'Cancel Proposal',
    closeLabel: 'Keep it',
    failedMessage: "Couldn't cancel the proposal. Check your connection and try again.",
    onConfirm: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof ConfirmDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Failed: Story = {
  args: { onConfirm: () => Promise.reject<void>(new Error('offline')) },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Cancel Proposal' }))
    await expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
  },
}
