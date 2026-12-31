import Box from '@mui/material/Box'
import type { Theme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useState } from 'react'
import { Outlet, useMatch } from 'react-router'
import { AccountMenu } from '../features/accounts/AccountMenu'
import { useAccountMenu } from '../features/accounts/useAccountMenu'
import { proposalMenuSections } from '../features/proposals/proposalMenu'
import { useProposalMenu } from '../features/proposals/useProposalMenu'
import { KeptChatsProvider } from '../features/chat/KeptChatsProvider'
import { Breadcrumb } from './Breadcrumb'
import { SideNav } from './SideNav'
import { SidePanelSlotProvider } from './sidePanelSlot'
import { typing } from './typing'
import { sectionShortcut, toggleSectionMenu, useMenuFocus } from './useMenuFocus'

/**
 * Signed-in layout, as in House Cue: the full-height left menu, then the page, with no top bar. The
 * page starts with its breadcrumb and keeps 16px from each side. An open account has a menu of its
 * own, 8px from the main one, and so has an open proposal, in place of its account's; only one of the two is open at a time (useMenuFocus). Phones and small
 * tablets have no room for two menus, so there it goes under Accounts in the left menu. A page's
 * right side panel (SidePanel) sits at the window's right edge.
 */
export function AppShell() {
  const smallScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'), { noSsr: true })
  const [panelSlot, setPanelSlot] = useState<HTMLElement | null>(null)
  const accountMenu = useAccountMenu()
  const proposalMenu = useProposalMenu()
  const menu = proposalMenu ?? accountMenu
  const items = menu?.items
  const accountNumber = useMatch('/accounts/:accountNumber/*')?.params.accountNumber
  const own = proposalMenu
    ? ({
        name: 'Proposal',
        sections: proposalMenuSections,
        back: proposalMenu.back,
        fixedSite: proposalMenu.site,
      } as const)
    : {}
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
              <AccountMenu
                {...own}
                items={items}
                site={accountMenu?.site}
                onePage={menu?.onePage}
                form="icons"
              />
            )
          }
        />
        {items && column && (
          <Box sx={{ pl: 1, flexShrink: 0, height: '100%', displayPrint: 'none' }}>
            <AccountMenu
              {...own}
              items={items}
              site={accountMenu?.site}
              onePage={menu?.onePage}
              form="column"
              title={proposalMenu?.title ?? (accountNumber && decodeURIComponent(accountNumber))}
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
            px: { xs: 1.5, sm: 2 },
            pt: 1.5,
            pb: 'var(--page-pad-bottom)',
            '--page-pad-bottom': '64px',
            // A page that fills the window (fillPageSx) takes the room left under the breadcrumb.
            '&:has(> [data-fill-page])': { display: 'flex', flexDirection: 'column' },
            '@media print': { overflow: 'visible', scrollbarGutter: 'auto', p: 0 },
          }}
        >
          <Breadcrumb />
          <SidePanelSlotProvider value={panelSlot}>
            <Outlet />
          </SidePanelSlotProvider>
        </Box>
        <Box
          ref={setPanelSlot}
          sx={{ flexShrink: 0, height: '100%', displayPrint: 'none', '&:empty': { display: 'none' } }}
        />
      </Box>
    </KeptChatsProvider>
  )
}
