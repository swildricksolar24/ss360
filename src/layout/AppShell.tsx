import Box from '@mui/material/Box'
import type { Theme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect } from 'react'
import { Outlet, useMatch } from 'react-router'
import { AccountMenu } from '../features/accounts/AccountMenu'
import { useAccountMenu } from '../features/accounts/useAccountMenu'
import { KeptChatsProvider } from '../features/chat/KeptChatsProvider'
import { Breadcrumb } from './Breadcrumb'
import { SideNav } from './SideNav'
import { typing } from './typing'
import { sectionShortcut, toggleSectionMenu, useMenuFocus } from './useMenuFocus'

/**
 * Signed-in layout, as in House Cue: the full-height left menu, then the page, with no top bar. The
 * page starts with its breadcrumb and keeps 24px from each side. An open account has a menu of its
 * own, 8px from the main one; only one of the two is open at a time (useMenuFocus). Phones and small
 * tablets have no room for two menus, so there it goes under Accounts in the left menu.
 */
export function AppShell() {
  const smallScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'), { noSsr: true })
  const menu = useAccountMenu()
  const items = menu?.items
  const accountNumber = useMatch('/accounts/:accountNumber/*')?.params.accountNumber
  const focus = useMenuFocus()
  const column = Boolean(items) && !smallScreen

  // ] folds and opens the account's menu, as in House Cue.
  useEffect(() => {
    if (!column) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== sectionShortcut || event.ctrlKey || event.metaKey || event.altKey) return
      if (typing(event.target)) return
      event.preventDefault()
      toggleSectionMenu()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [column])

  return (
    <KeptChatsProvider>
      <Box
        sx={{
          display: 'flex',
          height: '100vh',
          bgcolor: 'st.page',
          // On paper there's only the page itself, on as many sheets as it needs.
          '@media print': { display: 'block', height: 'auto' },
        }}
      >
        <SideNav
          sectioned={column}
          underAccounts={
            items &&
            smallScreen && (
              <AccountMenu items={items} site={menu?.site} onePage={menu?.onePage} form="icons" />
            )
          }
        />
        {items && column && (
          <Box sx={{ pl: 1, flexShrink: 0, height: '100%', displayPrint: 'none' }}>
            <AccountMenu
              items={items}
              site={menu?.site}
              onePage={menu?.onePage}
              form="column"
              title={accountNumber && decodeURIComponent(accountNumber)}
              collapsed={focus !== 'section'}
              onToggle={toggleSectionMenu}
            />
          </Box>
        )}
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
            px: { xs: 2, sm: 3 },
            pt: 3,
            pb: 'var(--page-pad-bottom)',
            '--page-pad-bottom': '64px',
            // A page that fills the window (fillPageSx) takes the room left under the breadcrumb.
            '&:has(> [data-fill-page])': { display: 'flex', flexDirection: 'column' },
            '@media print': { overflow: 'visible', scrollbarGutter: 'auto', p: 0 },
          }}
        >
          <Breadcrumb />
          <Outlet />
        </Box>
      </Box>
    </KeptChatsProvider>
  )
}
