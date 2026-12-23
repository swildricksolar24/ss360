import HeadsetMicOutlined from '@mui/icons-material/HeadsetMicOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Tooltip from '@mui/material/Tooltip'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import { ColorModeToggle } from '../app/ColorModeToggle'
import { headerButtonSx } from '../app/headerButton'
import { HelperMenu } from '../features/auth/HelperMenu'
import { useSignedInUser } from '../features/auth/signedInUser'
import { ChatButton } from '../features/chat/ChatButton'
import { useChatWindow } from '../features/chat/useChatWindow'
import { ProfileMenu } from '../features/profile/ProfileMenu'
import { useSupport } from '../features/support/useSupport'
import { sections, sectionsFor } from '../app/navigation'
import { layout } from '../theme'

/** Breadcrumb from the address: the section, then the record (e.g. an account number). */
function useCrumbs() {
  const { pathname, search } = useLocation()
  const [first, second, third, fourth, fifth] = pathname.split('/').filter(Boolean)
  // Settings opens from the profile menu, so it isn't one of the left menu's sections.
  if (first === 'settings') return [{ label: 'Settings', to: undefined }]
  const section = sections.find((s) => s.path === `/${first}`)
  if (!section) return []
  if (!second) return [{ label: section.label, to: undefined }]
  const list = { label: section.label, to: section.path }
  // The office's page about one dealer. Its address only has an id, which means nothing to a person.
  if (first === 'users') return [list, { label: 'User Details', to: undefined }]
  const record = decodeURIComponent(second)
  // A saved proposal has its own page under its account.
  if (third === 'proposals' && fourth && fourth !== 'new') {
    const account = { label: record, to: `/accounts/${second}/proposals` }
    return fifth === 'edit'
      ? [
          list,
          account,
          { label: fourth, to: pathname.replace(/\/edit$/, '') },
          { label: 'Edit Proposal', to: undefined },
        ]
      : [list, account, { label: fourth, to: undefined }]
  }
  // An order opens inside its account. Its Orders tab could lead straight back here, so Details it is.
  if (third === 'orders' && fourth)
    return [
      list,
      { label: record, to: `/accounts/${second}/details` },
      { label: `Order ${fourth}`, to: undefined },
    ]
  if (fourth === 'new')
    return [
      list,
      { label: record, to: pathname.replace(/\/new$/, search) },
      { label: 'Add Proposal', to: undefined },
    ]
  return [list, { label: record, to: undefined }]
}

/** Round 12 top bar: breadcrumb on the left; dark-mode switch, chat, Support and the profile menu on the right. */
export function TopBar() {
  const crumbs = useCrumbs()
  const user = useSignedInUser()
  const navigate = useNavigate()
  const chatInMenu = sectionsFor(user.role).some((s) => s.id === 'chat')
  const { chatWindow, chatOpen, unreadCount, openChat, toggleChat } = useChatWindow()
  const { openSupport, support } = useSupport({
    onChat: chatInMenu ? () => void navigate('/chat') : openChat,
  })
  return (
    <Box
      component="header"
      sx={{
        minHeight: layout.topBarHeight,
        flexShrink: 0,
        display: 'flex',
        displayPrint: 'none',
        alignItems: 'center',
        gap: 1.5,
        py: 1.25,
        pl: { xs: 2, md: 2.5 },
        pr: { xs: 2, md: 3.5 },
        bgcolor: 'background.default',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box
        component="nav"
        aria-label="Breadcrumb"
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          typography: 'body2',
          color: 'text.secondary',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}
      >
        {crumbs.map((c) =>
          c.to ? (
            // Phones only have room for the current page's name.
            <Box key={c.label} component="span" sx={{ display: { xs: 'none', sm: 'contents' } }}>
              <Link
                component={RouterLink}
                to={c.to}
                color="text.secondary"
                underline="always"
                sx={{ fontWeight: 500 }}
              >
                {c.label}
              </Link>
              <span aria-hidden="true">/</span>
            </Box>
          ) : (
            <Box
              key={c.label}
              component="b"
              aria-current="page"
              sx={{ color: 'text.primary', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              {c.label}
            </Box>
          ),
        )}
      </Box>
      {/* Help stays in reach on every page: the prototype's sign-in menu, then light/dark, chat, Support and the profile menu. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <HelperMenu />
        <ColorModeToggle />
        {/* The office has Chat in the left menu instead. */}
        {!chatInMenu && <ChatButton unread={unreadCount} open={chatOpen} onClick={toggleChat} />}
        {/* Phones only have room for it in the profile menu. */}
        <Tooltip title="Support">
          <IconButton
            aria-label="Support"
            aria-haspopup="dialog"
            onClick={(event) => openSupport(event.currentTarget)}
            sx={{ ...headerButtonSx, display: { xs: 'none', sm: 'inline-flex' } }}
          >
            <HeadsetMicOutlined />
          </IconButton>
        </Tooltip>
        <ProfileMenu
          user={user}
          onSupport={openSupport}
          onChat={chatInMenu ? undefined : openChat}
          unread={chatInMenu ? 0 : unreadCount}
        />
      </Box>
      {support}
      {!chatInMenu && chatWindow}
    </Box>
  )
}
