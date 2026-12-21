import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router'
import { DashboardPage } from './DashboardPage'

const meta = {
  title: 'Pages/Dashboard',
  component: DashboardPage,
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={[{ pathname: '/dashboard', state: { email: 'dealer@example.com' } }]}>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof DashboardPage>

export default meta
type Story = StoryObj<typeof meta>

export const SignedIn: Story = {}
