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
 * The signed-in frame, as in House Cue: the left menu (logo, profile card, Dashboard, Chat, Global
 * search, grouped sections, bottom icons) and the page, which starts with its breadcrumb; no top bar.
 * An open account's own menu sits 8px from the left menu on a computer, and the two take turns being
 * open; on phones and small tablets it goes under Accounts.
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
/** The left menu is the open one, so the account's folds to its icons. */
export const AccountOpenMainMenuOpen: Story = {
  ...AccountOpen,
  beforeEach: () => {
    sessionStorage.setItem('ss360-menu-focus', 'main')
    return () => sessionStorage.removeItem('ss360-menu-focus')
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
