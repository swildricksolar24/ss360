import type { Meta, StoryObj } from '@storybook/react-vite'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { AccountsView } from '../features/accounts/AccountsView'
import { DashboardView } from '../features/dashboard/DashboardView'
import { accounts, dashboard, users } from '../mocks/data/dealer'
import { AppShell } from './AppShell'

/** The signed-in frame: Brand Slate top bar, the Dealer sidebar, and the routed page. */
const meta = {
  title: 'Layout/AppShell',
  component: AppShell,
  parameters: { layout: 'fullscreen' },
  render: (_args, { parameters }) => (
    <RouterProvider
      router={createMemoryRouter(
        [
          {
            path: '/',
            element: <AppShell />,
            children: [
              {
                path: 'dashboard',
                element: <DashboardView data={dashboard} firstName="Dana" />,
              },
              {
                path: 'accounts',
                element: (
                  <AccountsView
                    accounts={accounts}
                    users={{ data: users, isError: false, refetch: () => {} }}
                    onSetStatus={async () => {}}
                    onTransfer={async () => {}}
                  />
                ),
              },
            ],
          },
        ],
        { initialEntries: [parameters.path ?? '/dashboard'] },
      )}
    />
  ),
} satisfies Meta<typeof AppShell>

export default meta
type Story = StoryObj<typeof meta>

export const Dashboard: Story = { parameters: { path: '/dashboard' } }
export const AccountsActive: Story = { parameters: { path: '/accounts' } }
/** After "Minimize menu": icons only, with each name on hover or focus. */
export const MenuMinimized: Story = {
  parameters: { path: '/dashboard' },
  beforeEach: () => {
    localStorage.setItem('ss360-menu', 'minimized')
    return () => localStorage.removeItem('ss360-menu')
  },
}
