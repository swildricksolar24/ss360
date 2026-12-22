import Box from '@mui/material/Box'
import { Outlet } from 'react-router'
import { SideNav } from './SideNav'
import { TopBar } from './TopBar'

/** Signed-in layout from Round 12: full-height left menu, then the top bar over the page. */
export function AppShell() {
  return (
    <Box
      sx={{
        display: 'flex',
        height: '100vh',
        bgcolor: 'background.default',
        // On paper there's only the page itself, on as many sheets as it needs.
        '@media print': { display: 'block', height: 'auto' },
      }}
    >
      <SideNav />
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          displayPrint: 'block',
        }}
      >
        <TopBar />
        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            overflowY: 'auto',
            // Keeps the page the same width whether or not it needs a scrollbar.
            scrollbarGutter: 'stable',
            px: { xs: 2, sm: 3, md: 3.5 },
            pt: 3,
            pb: 'var(--page-pad-bottom)',
            '--page-pad-bottom': '64px',
            bgcolor: 'st.page',
            '@media print': { overflow: 'visible', scrollbarGutter: 'auto', p: 0 },
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  )
}
