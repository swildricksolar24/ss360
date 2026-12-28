import type { Meta, StoryObj } from '@storybook/react-vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { AccountsView } from '../features/accounts/AccountsView'
import { DashboardView } from '../features/dashboard/DashboardView'
import { accountDetail, accounts, dashboard, orders, users } from '../mocks/data/dealer'
import { AppShell } from './AppShell'

const { accountNumber } = orders.find((o) => o.orderStatus === 'Attention Required')!
// Stories have no API, so the account the menu asks for is already here.
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
queryClient.setQueryData(['accounts', accountNumber], accountDetail(accountNumber))
const accountOpen = { path: `/accounts/${accountNumber}/details` }

/**
 * The signed-in frame: the left menu (top icons, profile card, grouped sections, bottom icons), the
 * top bar and the page. An open account's own menu sits beside its page from 1200px or with the left
 * menu minimized, and under Accounts when there is less room.
 */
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
              { path: 'accounts/:accountNumber/:tab', element: null },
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
/** The page itself is left empty here; see Pages/Dealer/Account. */
export const AccountOpen: Story = {
  parameters: accountOpen,
  decorators: [
    (Story) => (
      <QueryClientProvider client={queryClient}>
        <Story />
      </QueryClientProvider>
    ),
  ],
}
/** Only the left menu shrinks; the account's own menu stays as it is. */
export const AccountOpenMinimized: Story = {
  ...AccountOpen,
  beforeEach: () => {
    localStorage.setItem('ss360-menu', 'minimized')
    return () => localStorage.removeItem('ss360-menu')
  },
}
/** After "Minimize menu": icons only, with each name on hover or focus. */
export const MenuMinimized: Story = {
  parameters: { path: '/dashboard' },
  beforeEach: () => {
    localStorage.setItem('ss360-menu', 'minimized')
    return () => localStorage.removeItem('ss360-menu')
  },
}
/** "Expand on hover", picked in the profile menu: icons until the pointer rests on the menu. */
export const MenuExpandOnHover: Story = {
  parameters: { path: '/dashboard' },
  beforeEach: () => {
    localStorage.setItem('ss360-menu', 'hover')
    return () => localStorage.removeItem('ss360-menu')
  },
}
