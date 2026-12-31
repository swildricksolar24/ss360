import type { ReactNode } from 'react'
import { Navigate, type RouteObject } from 'react-router'
import { PlaceholderPage } from '../components/PlaceholderPage'
import { AccountPage } from '../features/accounts/AccountPage'
import { EditDetailsRedirect } from '../features/accounts/EditDetailsRedirect'
import { AccountsPage } from '../features/accounts/AccountsPage'
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage'
import { ChatPage } from '../features/chat/ChatPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { OrderPage } from '../features/orders/OrderPage'
import { ActivityLogPage } from '../features/accounts/ActivityLogPage'
import { OrdersPage } from '../features/orders/OrdersPage'
import { CustomerProposalPage } from '../features/proposals/CustomerProposalPage'
import { NewProposalPage } from '../features/proposals/NewProposalPage'
import { EditProposalRedirect, SavedProposalPage } from '../features/proposals/SavedProposalPage'
import { ProposalsPage } from '../features/proposals/ProposalsPage'
import { ReportsPage } from '../features/reports/ReportsPage'
import { RequestsSection } from '../features/requests/RequestsSection'
import { ResourcesPage } from '../features/resources/ResourcesPage'
import { SalesPage } from '../features/sales/SalesPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { SitesPage } from '../features/sites/SitesPage'
import { DealerDetailPage } from '../features/users/DealerDetailPage'
import { UsersPage } from '../features/users/UsersPage'
import { AppShell } from '../layout/AppShell'
import { RootLayout } from '../layout/RootLayout'
import { sections, type SectionId } from './navigation'
import { SectionPage } from './SectionPage'

/** The page for each sidebar section. */
const pages: Record<SectionId, ReactNode> = {
  dashboard: <DashboardPage />,
  chat: <ChatPage />,
  requests: <RequestsSection />,
  accounts: <AccountsPage />,
  sites: <SitesPage />,
  proposals: <ProposalsPage />,
  orders: <OrdersPage />,
  sales: <SalesPage />,
  reports: <ReportsPage />,
  resources: <ResourcesPage />,
  users: <UsersPage />,
}

/**
 * Every portal page gets a route here. The app opens on the login form. RootLayout wraps
 * everything so the prototype helper shows on every page.
 */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgotpassword', element: <ForgotPasswordPage /> },
      { path: '/resetpassword', element: <ResetPasswordPage /> },
      { path: '/proposal/:proposalNumber/:plan', element: <CustomerProposalPage /> },
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/login" replace /> },
          ...sections.map((s) => ({
            path: s.path.slice(1),
            element: <SectionPage section={s.id}>{pages[s.id]}</SectionPage>,
          })),
          { path: 'accounts/:accountNumber/:tab?', element: <AccountPage /> },
          { path: 'accounts/:accountNumber/activity', element: <ActivityLogPage /> },
          { path: 'accounts/:accountNumber/details/edit', element: <EditDetailsRedirect /> },
          { path: 'accounts/:accountNumber/proposals/new', element: <NewProposalPage /> },
          { path: 'accounts/:accountNumber/proposals/:proposalNumber', element: <SavedProposalPage /> },
          {
            path: 'accounts/:accountNumber/proposals/:proposalNumber/edit',
            element: <EditProposalRedirect />,
          },
          { path: 'accounts/:accountNumber/orders/:proposalNumber/:tab?', element: <OrderPage /> },
          { path: 'users/:userId', element: <DealerDetailPage /> },
          { path: 'settings/:tab?', element: <SettingsPage /> },
          { path: '*', element: <PlaceholderPage title="Page not found" /> },
        ],
      },
    ],
  },
]
