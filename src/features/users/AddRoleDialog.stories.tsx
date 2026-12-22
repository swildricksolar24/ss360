import type { Meta, StoryObj } from '@storybook/react-vite'
import { screen, userEvent } from 'storybook/test'
import { AddRoleDialog } from './AddRoleDialog'

/** Settings → Roles → Add Role. */
const meta = {
  title: 'Pages/Dealer/Settings/Add Role',
  component: AddRoleDialog,
  args: { roleNames: ['Energy Consultant'], onSubmit: async () => {}, onClose: () => {} },
} satisfies Meta<typeof AddRoleDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** An area's features, with one of them changed. */
export const AreaOpen: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Accounts' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Accounts, Files: Delete' }))
  },
}
