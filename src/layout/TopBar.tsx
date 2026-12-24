import ArrowBack from '@mui/icons-material/ArrowBack'
import HeadsetMicOutlined from '@mui/icons-material/HeadsetMicOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Tooltip from '@mui/material/Tooltip'
import type { ReactNode } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import { ColorModeToggle } from '../app/ColorModeToggle'
import { headerButtonSx } from '../app/headerButton'
import { HelperMenu } from '../features/auth/HelperMenu'
import { ChatButton } from '../features/chat/ChatButton'
import { settingsTabs } from '../features/settings/settingsTabs'
import { sections } from '../app/navigation'
import { layout } from '../theme'

/** Breadcrumb from the address: the section, then the record (e.g. an account number). */
function useCrumbs() {
  const { pathname, search } = useLocation()
  const [first, second, third, fourth, fifth] = pathname.split('/').filter(Boolean)
  // Settings opens from the profile menu, so it isn't one of the left menu's sections.
  if (first === 'settings') {
    const tab = settingsTabs.find((t) => t.value === second)
    return ['Settings', ...(tab ? [tab.label] : [])].map((label) => ({ label, to: undefined }))
  }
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

export interface TopBarProps {
  /** Phones and small tablets have no left menu, so its buttons are here. */
  phone?: {
    menu: ReactNode
    chat?: { unread: number; open: boolean; onToggle: (button: HTMLElement) => void }
    onSupport: (button: HTMLElement) => void
    profile: ReactNode
  }
}

/** Goes to the page before, or up a level when this is the first one. */
function BackButton({ parent }: { parent: string }) {
  const navigate = useNavigate()
  function goBack() {
    const before = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0
    void (before ? navigate(-1) : navigate(parent))
  }
  return (
    <Tooltip title="Go back">
      <IconButton
        aria-label="Go back"
        onClick={goBack}
        // Phones have no room for it.
        sx={{ ...headerButtonSx, display: { xs: 'none', sm: 'inline-flex' } }}
      >
        <ArrowBack fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}

/** The top bar: back and the breadcrumb on the left; the sign-in helper and dark-mode switch on the right. */
export function TopBar({ phone }: TopBarProps) {
  const crumbs = useCrumbs()
  const parent = crumbs.findLast((c) => c.to)?.to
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
      {phone?.menu}
      {parent && <BackButton parent={parent} />}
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
        {crumbs.map((c, index) =>
          index < crumbs.length - 1 ? (
            // Phones only have room for the current page's name.
            <Box key={c.label} component="span" sx={{ display: { xs: 'none', sm: 'contents' } }}>
              {c.to ? (
                <Link
                  component={RouterLink}
                  to={c.to}
                  color="text.secondary"
                  underline="always"
                  sx={{ fontWeight: 500 }}
                >
                  {c.label}
                </Link>
              ) : (
                <span>{c.label}</span>
              )}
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
      {/* The prototype's sign-in menu, then light/dark. Phones also have chat, Support and the profile menu here. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <HelperMenu />
        <ColorModeToggle />
        {phone?.chat && (
          <ChatButton unread={phone.chat.unread} open={phone.chat.open} onClick={phone.chat.onToggle} />
        )}
        {phone && (
          // Phones only have room for it in the profile menu.
          <Tooltip title="Support">
            <IconButton
              aria-label="Support"
              aria-haspopup="dialog"
              onClick={(event) => phone.onSupport(event.currentTarget)}
              sx={{ ...headerButtonSx, display: { xs: 'none', sm: 'inline-flex' } }}
            >
              <HeadsetMicOutlined />
            </IconButton>
          </Tooltip>
        )}
        {phone?.profile}
      </Box>
    </Box>
  )
}
