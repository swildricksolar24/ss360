import Box from '@mui/material/Box'
import type { Theme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Outlet } from 'react-router'
import { AccountMenu, type AccountMenuForm } from '../features/accounts/AccountMenu'
import { useAccountMenu } from '../features/accounts/useAccountMenu'
import { KeptChatsProvider } from '../features/chat/KeptChatsProvider'
import { SideNav } from './SideNav'
import { TopBar } from './TopBar'
import { useMenuMinimized } from './useMenuMinimized'

/**
 * Signed-in layout from Round 12: full-height left menu, then the top bar over the page. An open
 * account has a menu of its own, beside the page. Minimizing the left menu leaves it as it is. Where
 * there's no room for both, it goes under Accounts in the left menu.
 */
export function AppShell() {
  const [minimized, toggleMinimized] = useMenuMinimized()
  const smallScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const wide = useMediaQuery((theme: Theme) => theme.breakpoints.up('lg'))
  const form: AccountMenuForm = smallScreen ? 'icons' : wide || minimized ? 'column' : 'nested'
  const items = useAccountMenu()
  const accountMenu = items && <AccountMenu items={items} form={form} />

  return (
    <KeptChatsProvider>
      <Box
        sx={{
          display: 'flex',
          height: '100vh',
          bgcolor: 'background.default',
          // On paper there's only the page itself, on as many sheets as it needs.
          '@media print': { display: 'block', height: 'auto' },
        }}
      >
        <SideNav
          minimized={minimized}
          onToggleMinimized={toggleMinimized}
          underAccounts={form !== 'column' && accountMenu}
        />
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
          <Box sx={{ flex: 1, minHeight: 0, display: 'flex', displayPrint: 'block' }}>
            {form === 'column' && accountMenu}
            <Box
              component="main"
              sx={{
                flex: 1,
                minWidth: 0,
                overflowY: 'auto',
                // Text for screen readers scrolls with the page instead of making the whole window taller.
                position: 'relative',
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
      </Box>
    </KeptChatsProvider>
  )
}
