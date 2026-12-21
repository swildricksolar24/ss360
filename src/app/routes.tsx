import { Navigate, type RouteObject } from 'react-router'
import { PlaceholderPage } from '../components/PlaceholderPage'
import { LoginPage } from '../features/auth/LoginPage'
import { AppShell } from '../layout/AppShell'
import { sections } from './navigation'

/**
 * Every portal page gets a route here. Sections start as placeholders; when a page is
 * rebuilt, swap its `element` for the real page from `src/features/<section>`.
 */
export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      ...sections.map((s) => ({ path: s.path.slice(1), element: <PlaceholderPage title={s.label} /> })),
      { path: '*', element: <PlaceholderPage title="Page not found" /> },
    ],
  },
]
