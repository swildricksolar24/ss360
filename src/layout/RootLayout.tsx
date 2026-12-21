import { Outlet } from 'react-router'

/** Wraps every route. The prototype helper now lives beside the light/dark button (TopBar, LoginPage). */
export function RootLayout() {
  return <Outlet />
}
