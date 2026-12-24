import Box from '@mui/material/Box'
import type { Theme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useEffectEvent } from 'react'
import { Outlet, useNavigate } from 'react-router'
import { sectionsFor } from '../app/navigation'
import { useAccountMenu } from '../features/accounts/useAccountMenu'
import { useSignedInUser } from '../features/auth/signedInUser'
import { ChatMenuButton } from '../features/chat/ChatButton'
import { KeptChatsProvider } from '../features/chat/KeptChatsProvider'
import { useChatWindow } from '../features/chat/useChatWindow'
import { ProfileMenu } from '../features/profile/ProfileMenu'
import { useSettingsMenu } from '../features/settings/useSettingsMenu'
import { useSupport } from '../features/support/useSupport'
import { SectionMenuContext, shortcutBlocked, useMenus } from './menus'
import { PhoneMenu } from './PhoneMenu'
import { SectionNav } from './SectionNav'
import { SideNav } from './SideNav'
import { TopBar } from './TopBar'

/**
 * Signed-in layout: full-height left menu, then the top bar over the page. An open account and Settings
 * have a second menu beside the page. Only one of the two is open at a time; the other is icons.
 * Below 900px both are behind a ☰ button.
 */
export function AppShell() {
  return (
    <KeptChatsProvider>
      <Shell />
    </KeptChatsProvider>
  )
}

function Shell() {
  const smallScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const user = useSignedInUser()
  const navigate = useNavigate()
  const accountMenu = useAccountMenu()
  const settingsMenu = useSettingsMenu()
  const section = accountMenu ?? settingsMenu
  const { mainFolded, sectionFolded, opensOnHover, toggleMain, toggleSection } = useMenus(Boolean(section))

  // The office and the DRM have Chat among the sections instead.
  const chatPage = sectionsFor(user.role).some((s) => s.id === 'chat')
  const { chatWindow, chatOpen, unreadCount, openChat, toggleChat } = useChatWindow()
  const { openSupport, support } = useSupport({
    onChat: chatPage ? () => void navigate('/chat') : openChat,
  })
  const chat = chatPage ? undefined : { unread: unreadCount, open: chatOpen, onToggle: toggleChat }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (smallScreen || (event.key !== '[' && event.key !== ']') || shortcutBlocked(event)) return
    if (event.key === '[') toggleMain()
    else if (section) toggleSection()
    else return
    event.preventDefault()
  })
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event)
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])

  return (
    <SectionMenuContext value={!section || smallScreen ? 'none' : sectionFolded ? 'icons' : 'open'}>
      <Box
        sx={{
          display: 'flex',
          height: '100vh',
          bgcolor: 'background.default',
          // On paper there's only the page itself, on as many sheets as it needs.
          '@media print': { display: 'block', height: 'auto' },
        }}
      >
        {!smallScreen && (
          <SideNav
            folded={mainFolded}
            onToggle={toggleMain}
            opensOnHover={opensOnHover}
            profile={(folded) => (
              <ProfileMenu user={user} onSupport={openSupport} form={folded ? 'icon' : 'card'} />
            )}
            chat={chat && <ChatMenuButton unread={chat.unread} open={chat.open} onClick={chat.onToggle} />}
            onSupport={openSupport}
          />
        )}
        {!smallScreen && section && (
          <SectionNav menu={section} folded={sectionFolded} onToggle={toggleSection} />
        )}
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            displayPrint: 'block',
          }}
        >
          <TopBar
            phone={
              smallScreen
                ? {
                    menu: <PhoneMenu section={section} />,
                    chat,
                    onSupport: openSupport,
                    profile: (
                      <ProfileMenu
                        user={user}
                        onSupport={openSupport}
                        onChat={chatPage ? undefined : openChat}
                        unread={chatPage ? 0 : unreadCount}
                      />
                    ),
                  }
                : undefined
            }
          />
          <Box
            component="main"
            sx={{
              flex: 1,
              minHeight: 0,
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
      {support}
      {!chatPage && chatWindow}
    </SectionMenuContext>
  )
}
