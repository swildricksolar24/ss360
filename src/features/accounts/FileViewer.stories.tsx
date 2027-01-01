import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { accountDetail } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { FileViewer } from './FileViewer'

const { files, sites } = accountDetail('C1000130')!

/** A file from an account's Files table, shown large. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Account/File',
  component: FileViewer,
  args: {
    files,
    openId: files[0].id,
    onOpen: () => {},
    sites,
    onRename: async () => {},
    onDelete: async () => {},
  },
  decorators: [withRouter('/accounts')],
} satisfies Meta<typeof FileViewer>

export default meta
type Story = StoryObj<typeof meta>

export const AFile: Story = {}
/** With its Details showing. */
export const WithDetails: Story = {
  play: async () => userEvent.click(await screen.findByRole('button', { name: 'Details' })),
}
/** Filling the screen. */
export const Expanded: Story = {
  play: async () => userEvent.click(await screen.findByRole('button', { name: 'Expand' })),
}
/** As a DRM sees it: nothing to change or delete. */
export const ReadOnly: Story = { args: { onRename: undefined, onDelete: undefined } }
/** Opened from a proposal: it can come off the proposal, but isn't deleted there. */
export const OnAProposal: Story = {
  args: { onDelete: undefined, onUnlink: async () => {} },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Remove from Proposal' }))
    await expect(await screen.findByText(/It stays with the site's files/)).toBeInTheDocument()
  },
}
