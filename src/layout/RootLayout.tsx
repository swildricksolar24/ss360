import { Outlet } from 'react-router'

/** Wraps every route. The prototype helper is on the login page (HelperMenu) and in the profile menu. */
export function RootLayout() {
  return <Outlet />
}
