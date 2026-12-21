import Box from '@mui/material/Box'
import { Outlet } from 'react-router'
import { SideNav } from './SideNav'
import { TopBar } from './TopBar'

/** Signed-in layout from Round 12: full-height left menu, then the top bar over the page. */
export function AppShell() {
  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}>
      <SideNav />
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <TopBar />
        <Box
          component="main"
          sx={{ flex: 1, minWidth: 0, overflowY: 'auto', px: { xs: 2, sm: 3, md: 3.5 }, pt: 3, pb: 8 }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  )
}
