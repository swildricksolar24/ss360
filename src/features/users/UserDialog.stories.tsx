import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import type { UserStatus } from '../../api/types'
import { users } from '../../mocks/data/dealer'
import { roles, systemChoices, systemSettings } from '../../mocks/data/settings'
import { UserDialog } from './UserDialog'

/** Users → Add User, and Edit User from a user's name. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Users/Add and Edit User',
  component: UserDialog,
  args: {
    roles: roles.filter((r) => r.status === 'Active'),
    roleNames: roles.map((r) => r.name),
    takenEmails: users.map((u) => u.email),
    defaults: systemSettings.newUser,
    choices: systemChoices,
    onSubmit: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof UserDialog>

export default meta
type Story = StoryObj<typeof meta>
const open = async (tab: string) => userEvent.click(await screen.findByRole('tab', { name: tab }))

export const UserDetails: Story = {}
export const MissingAnswers: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add User' }))
    await expect(await screen.findByText("Enter the user's name")).toBeInTheDocument()
  },
}
export const SystemSettings: Story = { play: () => open('System Settings') }
/** Changing what the role allows asks for a name, and saves a new role. */
export const ChangedPermissions: Story = {
  play: async () => {
    await open('Config Settings')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Reports: Read' }))
    await expect(await screen.findByRole('textbox', { name: /^Role Name/ })).toBeInTheDocument()
  },
}

const existing = (status: UserStatus, deactivateNotes = '') => ({
  user: { ...users.find((u) => u.role === roles[0].name)!, status },
  role: roles[0],
  defaults: systemSettings.newUser,
  deactivateNotes,
})
export const EditUser: Story = { args: { existing: existing('Active') } }
export const EditInactiveUser: Story = {
  args: { existing: existing('Inactive', 'Moved to another office.') },
}
