import { Outlet } from 'react-router'
import { HelperPanel } from '../features/auth/HelperPanel'

/** Wraps every route, so the prototype helper panel shows on every page, login included. */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <HelperPanel />
    </>
  )
}
