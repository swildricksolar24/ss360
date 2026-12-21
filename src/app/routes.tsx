import type { ReactNode } from 'react'
import { Navigate, type RouteObject } from 'react-router'
import { PlaceholderPage } from '../components/PlaceholderPage'
import { LoginPage } from '../features/auth/LoginPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { AppShell } from '../layout/AppShell'
import { RootLayout } from '../layout/RootLayout'
import { sections, type SectionId } from './navigation'

/** Sections that have a real page. The rest show a placeholder until they're rebuilt. */
const pages: Partial<Record<SectionId, ReactNode>> = {
  dashboard: <DashboardPage />,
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
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/login" replace /> },
          ...sections.map((s) => ({
            path: s.path.slice(1),
            element: pages[s.id] ?? <PlaceholderPage title={s.label} />,
          })),
          { path: '*', element: <PlaceholderPage title="Page not found" /> },
        ],
      },
    ],
  },
]
