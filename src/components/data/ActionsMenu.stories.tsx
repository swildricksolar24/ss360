import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { ActionsMenu } from './ActionsMenu'

/** Things to do with one record. For the checked rows of a table, use `TableActionsMenu`. */
const meta = {
  title: 'Data/ActionsMenu',
  component: ActionsMenu,
  args: {
    label: 'More',
    actions: [
      { label: 'Request Site Survey', onSelect: () => {} },
      { label: 'Cancel Proposal', onSelect: () => {} },
    ],
  },
} satisfies Meta<typeof ActionsMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Open: Story = {
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'More' }))
    await expect(await screen.findByRole('menuitem', { name: 'Cancel Proposal' })).toBeInTheDocument()
  },
}
