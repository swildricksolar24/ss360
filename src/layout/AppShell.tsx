import Box from '@mui/material/Box'
import { Outlet } from 'react-router'
import { SideNav } from './SideNav'
import { TopBar } from './TopBar'

/** Signed-in layout: top bar, sidebar, and the routed page on the right. */
export function AppShell() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar />
      <Box sx={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <SideNav />
        <Box component="main" sx={{ flex: 1, overflowY: 'auto', p: 4 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  )
}
